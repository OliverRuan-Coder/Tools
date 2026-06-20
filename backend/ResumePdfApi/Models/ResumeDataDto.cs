using System.Text.Json.Serialization;

namespace ResumePdfApi.Models;

/// <summary>
/// 前端发送的简历导出请求 DTO（含多列布局信息）
/// </summary>
public class ExportPdfRequest
{
    [JsonPropertyName("title")]
    public string Title { get; set; } = "简历";

    [JsonPropertyName("layout")]
    public ExportLayoutDto? Layout { get; set; }

    [JsonPropertyName("blocks")]
    public List<ExportBlockDto> Blocks { get; set; } = new();
}

public class ExportLayoutDto
{
    [JsonPropertyName("presetId")]
    public string PresetId { get; set; } = "single";

    [JsonPropertyName("columns")]
    public List<ExportColumnDto> Columns { get; set; } = new();
}

public class ExportColumnDto
{
    [JsonPropertyName("id")]
    public string Id { get; set; } = string.Empty;

    [JsonPropertyName("widthPercent")]
    public int WidthPercent { get; set; }
}

public class ExportBlockDto
{
    [JsonPropertyName("type")]
    public string Type { get; set; } = string.Empty;

    [JsonPropertyName("content")]
    public string Content { get; set; } = string.Empty;

    [JsonPropertyName("styles")]
    public Dictionary<string, object>? Styles { get; set; }

    [JsonPropertyName("columnId")]
    public string ColumnId { get; set; } = "col-1";

    [JsonPropertyName("sortOrder")]
    public int SortOrder { get; set; }
}
