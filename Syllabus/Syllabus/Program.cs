using Microsoft.EntityFrameworkCore;
using Microsoft.SemanticKernel;
using Syllabus.Interface;
using Syllabus.Services;
// using Syllabus.Data; // Uncomment after you create your AppDbContext

var builder = WebApplication.CreateBuilder(args);

// 1. Add Controllers & OpenAPI
builder.Services.AddControllers();
builder.Services.AddOpenApi();

// 2. Add In-Memory Cache (for caching parsed semester syllabi)
builder.Services.AddMemoryCache();




// Example: OpenAI connector (swap to AddAzureOpenAIChatCompletion if using Azure)
var geminiKey = builder.Configuration["Gemini:ApiKey"]
    ?? Environment.GetEnvironmentVariable("GEMINI_API_KEY")
    ?? throw new InvalidOperationException("Missing Gemini API key.");


var modelId = builder.Configuration["Gemini:ModelId"] ?? "gemini-2.5-flash";

builder.Services.AddGoogleAIGeminiChatCompletion(
    modelId: modelId,
    apiKey: geminiKey);

builder.Services.AddScoped<SyllabusAiService>();


builder.Services.AddScoped<IPdfParserService, PdfParserService>();

// 3. Add EF Core + SQL Server (uncomment once you create AppDbContext)
/*
builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseSqlServer(builder.Configuration.GetConnectionString("DefaultConnection")));
*/

// 4. Add CORS so Angular (localhost:4200) can call this APIs
builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowFrontend", policy =>
    {
        policy.WithOrigins(
                "http://localhost:4200",
                "https://localhost",
                "capacitor://localhost",
                "https://genaijntuh-1.onrender.com"
              )
              .AllowAnyHeader()
              .AllowAnyMethod();
    });
});





var app = builder.Build();

// after builder.Build()
app.UseCors("AngularDev");


if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
    app.UseSwaggerUI(options =>
    {
        options.SwaggerEndpoint("/openapi/v1.json", "Syllabus API v1");
    });
}

app.UseDefaultFiles(); // serves index.html
app.UseStaticFiles();  // serves JS/CSS/KaTeX/Mermaid assets

app.UseHttpsRedirection();

// Apply CORS before Authorization & MapControllers
app.UseCors("AllowFrontend");

app.UseAuthorization();

app.MapControllers();

app.MapFallbackToFile("index.html"); // Angular client-side routes
app.Run();

