# ================================================================
# .NET 8 WebAPI — PuppeteerSharp PDF 导出后端
# 基于 ASP.NET 8 运行时 + Chromium 依赖
# ================================================================

FROM mcr.microsoft.com/dotnet/sdk:8.0 AS build
WORKDIR /src

# 还原依赖
COPY ResumePdfApi.csproj .
RUN dotnet restore

# 构建
COPY . .
RUN dotnet publish -c Release -o /app/publish

# ================================================================
# 运行阶段
# ================================================================
FROM mcr.microsoft.com/dotnet/aspnet:8.0 AS runtime

# 安装 Chromium 依赖（PuppeteerSharp 无头浏览器所需）
RUN apt-get update && apt-get install -y --no-install-recommends \
    chromium \
    libnss3 \
    libnspr4 \
    libatk1.0-0t64 \
    libatk-bridge2.0-0t64 \
    libcups2t64 \
    libdrm2 \
    libdbus-1-3 \
    libxkbcommon0 \
    libxcomposite1 \
    libxdamage1 \
    libxfixes3 \
    libxrandr2 \
    libgbm1 \
    libasound2t64 \
    fonts-noto-cjk \
    && rm -rf /var/lib/apt/lists/*

# 设置 Chromium 路径环境变量（PuppeteerSharp 自动识别）
ENV PUPPETEER_EXECUTABLE_PATH=/usr/bin/chromium

WORKDIR /app
COPY --from=build /app/publish .

EXPOSE 5000
ENV ASPNETCORE_URLS=http://+:5000
ENV ASPNETCORE_ENVIRONMENT=Production

ENTRYPOINT ["dotnet", "ResumePdfApi.dll"]
