using Microsoft.AspNetCore.Mvc;
using PuppeteerSharp;
using PuppeteerSharp.Media;
using ResumePdfApi.Models;

namespace ResumePdfApi.Controllers;

/// <summary>
/// PDF 导出控制器
/// 使用 PuppeteerSharp（无头 Chromium）渲染前端 HTML 并生成 PDF
/// 保真度远高于 QuestPDF 手动排版
/// </summary>
[ApiController]
[Route("api/[controller]")]
public class ExportController : ControllerBase
{
    /// <summary>
    /// POST /api/export/pdf
    /// 接收简历数据 DTO，生成 HTML 页面，用 PuppeteerSharp 渲染为 PDF 返回
    /// </summary>
    [HttpPost("pdf")]
    public async Task<IActionResult> ExportPdf([FromBody] ExportPdfRequest request)
    {
        if (request.Blocks == null || request.Blocks.Count == 0)
            return BadRequest("简历内容不能为空");

        try
        {
            // 1. 构建完整的 HTML 文档
            var html = BuildHtmlDocument(request);

            // 2. 使用 PuppeteerSharp 渲染 PDF
            var pdfBytes = await RenderPdfAsync(html);

            // 3. 返回 PDF 文件
            var filename = $"{SanitizeFilename(request.Title)}.pdf";
            return File(pdfBytes, "application/pdf", filename);
        }
        catch (Exception ex)
        {
            return StatusCode(500, $"PDF 生成失败: {ex.Message}");
        }
    }

    /// <summary>
    /// 将简历 DTO 组装为完整的 HTML 页面（含内联 CSS + 多列布局）
    /// </summary>
    private string BuildHtmlDocument(ExportPdfRequest request)
    {
        var columns = request.Layout?.Columns ?? new List<ExportColumnDto>
        {
            new() { Id = "col-1", WidthPercent = 100 }
        };

        // 按列分组渲染
        var columnsHtml = new System.Text.StringBuilder();

        foreach (var col in columns)
        {
            var colBlocks = request.Blocks
                .Where(b => b.ColumnId == col.Id)
                .OrderBy(b => b.SortOrder)
                .ToList();

            var blockHtml = new System.Text.StringBuilder();
            foreach (var block in colBlocks)
            {
                var styleCss = BuildInlineStyle(block.Styles);
                blockHtml.Append(block.Type switch
                {
                    "heading" => $@"<div style=""{styleCss}""><h2 style=""margin:0; font-size:24px; font-weight:700; color:#1a1a1a; line-height:1.3;"">{EscapeHtml(block.Content)}</h2></div>",
                    "paragraph" => $@"<div style=""{styleCss}""><p style=""margin:0; font-size:14px; line-height:1.7; color:#333;"">{EscapeHtml(block.Content).Replace("\n", "<br>")}</p></div>",
                    "list" => $@"<div style=""{styleCss}""><pre style=""margin:0; font-size:14px; line-height:1.7; color:#333; font-family:inherit; white-space:pre-wrap;"">{EscapeHtml(block.Content)}</pre></div>",
                    "divider" => $@"<div style=""{styleCss}""><hr style=""border:none; border-top:1px solid #ddd; margin:8px 0;"" /></div>",
                    "image" => $@"<div style=""{styleCss} text-align:center;""><p style=""color:#888; font-size:13px; font-style:italic;"">{EscapeHtml(block.Content)}</p></div>",
                    "icon" => $@"<div style=""{styleCss}""><p style=""color:#888; font-size:13px;"">{EscapeHtml(block.Content)}</p></div>",
                    _ => $@"<div style=""{styleCss}""><p>{EscapeHtml(block.Content)}</p></div>",
                });
            }

            columnsHtml.Append($@"
            <div style=""width:{col.WidthPercent}%; padding:0 12px; vertical-align:top;"">
              {blockHtml}
            </div>");
        }

        // 单列时用普通布局，多列时用 CSS table 布局（PDF 兼容性最好）
        var multiCol = columns.Count > 1;
        var bodyStyle = multiCol
            ? "padding: 32px 40px; max-width: 100%;"
            : "padding: 48px 56px; max-width: 800px; margin: 0 auto;";
        var columnsContainer = multiCol
            ? $@"<div style=""display:table; width:100%; table-layout:fixed; border-spacing:0;"">{columnsHtml}</div>"
            : columnsHtml.ToString();

        return $@"<!DOCTYPE html>
<html lang=""zh-CN"">
<head>
<meta charset=""UTF-8"">
<title>{EscapeHtml(request.Title)}</title>
<style>
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Noto+Sans+SC:wght@400;500;700&display=swap');
  * {{ margin: 0; padding: 0; box-sizing: border-box; }}
  body {{
    font-family: 'Inter', 'Noto Sans SC', -apple-system, BlinkMacSystemFont, sans-serif;
    color: #333;
    {bodyStyle}
    -webkit-font-smoothing: antialiased;
  }}
  .doc-title {{
    text-align: center;
    font-size: 28px;
    font-weight: 700;
    margin-bottom: 32px;
    color: #1a1a1a;
  }}
  @page {{
    size: A4;
    margin: 2cm;
  }}
</style>
</head>
<body>
<h1 class=""doc-title"">{EscapeHtml(request.Title)}</h1>
{columnsContainer}
</body>
</html>";
    }

    /// <summary>
    /// 将 styles 字典转内联 CSS 字符串
    /// </summary>
    private static string BuildInlineStyle(Dictionary<string, object>? styles)
    {
        if (styles == null) return "";
        var parts = new List<string>();
        foreach (var kv in styles)
        {
            var val = kv.Value?.ToString() ?? "";
            if (string.IsNullOrEmpty(val)) continue;

            var cssKey = kv.Key switch
            {
                "textAlign" => "text-align",
                "fontSize" => "font-size",
                "fontFamily" => "font-family",
                "fontWeight" => "font-weight",
                "fontStyle" => "font-style",
                "marginTop" => "margin-top",
                "marginBottom" => "margin-bottom",
                "lineHeight" => "line-height",
                "paddingLeft" => "padding-left",
                "paddingRight" => "padding-right",
                "color" => "color",
                _ => kv.Key
            };

            var cssVal = int.TryParse(val, out _) && !cssKey.Contains("color") && !cssKey.Contains("family")
                ? $"{val}px"
                : val;

            parts.Add($"{cssKey}: {cssVal}");
        }
        return string.Join("; ", parts);
    }

    /// <summary>
    /// PuppeteerSharp 渲染 HTML → PDF 字节
    /// 首次运行会自动下载 Chromium（约 170MB，仅一次）
    /// </summary>
    private static async Task<byte[]> RenderPdfAsync(string html)
    {
        // 检查系统环境变量：Docker 中预装 Chromium，本地开发则自动下载
        var executablePath = Environment.GetEnvironmentVariable("PUPPETEER_EXECUTABLE_PATH");
        if (string.IsNullOrEmpty(executablePath))
        {
            var browserFetcher = new BrowserFetcher();
            await browserFetcher.DownloadAsync();
        }

        var launchOptions = new LaunchOptions
        {
            Headless = true,
            Args = new[]
            {
                "--no-sandbox",
                "--disable-setuid-sandbox",
                "--disable-dev-shm-usage",
                "--disable-gpu",
            },
        };
        if (!string.IsNullOrEmpty(executablePath))
        {
            launchOptions.ExecutablePath = executablePath;
        }

        await using var browser = await Puppeteer.LaunchAsync(launchOptions);

        await using var page = await browser.NewPageAsync();
        await page.SetContentAsync(html, new NavigationOptions
        {
            WaitUntil = new[] { WaitUntilNavigation.Networkidle0 },
            Timeout = 15000,
        });

        var pdfBytes = await page.PdfDataAsync(new PdfOptions
        {
            Format = PaperFormat.A4,
            PrintBackground = true,
            MarginOptions = new MarginOptions
            {
                Top = "20mm",
                Bottom = "20mm",
                Left = "15mm",
                Right = "15mm",
            },
        });

        return pdfBytes!;
    }

    /// <summary>
    /// HTML 转义
    /// </summary>
    private static string EscapeHtml(string text)
    {
        return System.Net.WebUtility.HtmlEncode(text);
    }

    /// <summary>
    /// 安全处理文件名
    /// </summary>
    private static string SanitizeFilename(string name)
    {
        var invalid = Path.GetInvalidFileNameChars();
        var sanitized = new string(name.Where(ch => !invalid.Contains(ch)).ToArray());
        return string.IsNullOrWhiteSpace(sanitized) ? "resume" : sanitized;
    }
}
