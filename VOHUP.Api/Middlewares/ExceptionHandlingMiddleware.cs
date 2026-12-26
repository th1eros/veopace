
using System.Net;
using Microsoft.AspNetCore.Mvc;
using VOHUP.Domain.Exceptions;

namespace VOHUP.Api.Middlewares;

public class ExceptionHandlingMiddleware
{
    private readonly RequestDelegate _next;
    private readonly ILogger<ExceptionHandlingMiddleware> _logger;

    public ExceptionHandlingMiddleware(
        RequestDelegate next,
        ILogger<ExceptionHandlingMiddleware> logger)
    {
        _next = next;
        _logger = logger;
    }

    public async Task InvokeAsync(HttpContext context)
    {
        try
        {
            await _next(context);
        }
        catch (Exception ex)
        {
            if (context.Response.HasStarted)
            {
                _logger.LogError(ex, "Erro após o início da resposta HTTP.");
                throw;
            }

            _logger.LogError(ex, "Erro durante o processamento da requisição.");

            context.Response.Clear();
            context.Response.ContentType = "application/problem+json";

            var statusCode = ex switch
            {
                NotFoundException => (int)HttpStatusCode.NotFound,
                UnauthorizedAccessException => (int)HttpStatusCode.Unauthorized,
                ConflictException => (int)HttpStatusCode.Conflict,
                ArgumentException => (int)HttpStatusCode.BadRequest,
                _ => (int)HttpStatusCode.InternalServerError
            };

            var title = statusCode switch
            {
                400 => "Dados inválidos",
                401 => "Não autorizado",
                404 => "Não encontrado",
                409 => "Conflito",
                _ => "Erro interno"
            };

            var detail = statusCode switch
            {
                400 or 404 or 409 => ex.Message,
                401 => "Credenciais inválidas.",
                _ => "Ocorreu um erro interno. Tente novamente mais tarde."
            };

            context.Response.StatusCode = statusCode;

            await context.Response.WriteAsJsonAsync(new ProblemDetails
            {
                Status = statusCode,
                Title = title,
                Detail = detail
            });
        }
    }
}
