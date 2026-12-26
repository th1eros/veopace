using System.Text.Json;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Logging;
using Moq;
using VOHUP.Api.Middlewares;
using VOHUP.Domain.Exceptions;

namespace VOHUP.Api.Tests.Middlewares;

public class ExceptionHandlingMiddlewareTests
{
    [Theory]
    [InlineData(400, "Dados inválidos")]
    [InlineData(401, "Não autorizado")]
    [InlineData(404, "Não encontrado")]
    [InlineData(409, "Conflito")]
    [InlineData(500, "Erro interno")]
    public async Task InvokeAsync_ShouldReturnExpectedStatusCode(
        int expectedStatusCode,
        string expectedTitle)
    {
        var exception = expectedStatusCode switch
        {
            400 => new ArgumentException("Entrada inválida."),
            401 => new UnauthorizedAccessException("Credenciais inválidas."),
            404 => new NotFoundException("Recurso não encontrado."),
            409 => new ConflictException("E-mail já cadastrado."),
            _ => new Exception("Erro interno sensível.")
        };

        var context = new DefaultHttpContext();
        context.Response.Body = new MemoryStream();

        var logger = new Mock<ILogger<ExceptionHandlingMiddleware>>();

        var middleware = new ExceptionHandlingMiddleware(
            _ => throw exception,
            logger.Object);

        await middleware.InvokeAsync(context);

        Assert.Equal(expectedStatusCode, context.Response.StatusCode);

        context.Response.Body.Position = 0;

        var response = await JsonDocument.ParseAsync(context.Response.Body);

        Assert.Equal(
            expectedTitle,
            response.RootElement.GetProperty("title").GetString());

        if (expectedStatusCode == 500)
        {
            Assert.Equal(
                "Ocorreu um erro interno. Tente novamente mais tarde.",
                response.RootElement.GetProperty("detail").GetString());

            Assert.DoesNotContain(
                "Erro interno sensível.",
                response.RootElement.GetProperty("detail").GetString());
        }
    }
}