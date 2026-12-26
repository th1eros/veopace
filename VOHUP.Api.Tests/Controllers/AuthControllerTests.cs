using Microsoft.AspNetCore.Mvc;
using Moq;
using VOHUP.Api.Controllers;
using VOHUP.Application.DTOs;
using VOHUP.Application.Interfaces;
using Xunit;

namespace VOHUP.Api.Tests.Controllers;

public class AuthControllerTests
{
    private readonly Mock<IAuthService> _authServiceMock;
    private readonly AuthController _controller;

    public AuthControllerTests()
    {
        _authServiceMock = new Mock<IAuthService>();
        _controller = new AuthController(_authServiceMock.Object);
    }

    [Fact]
    public async Task Register_ReturnsOk_WhenRequestIsValid()
    {
        var dto = new RegisterDto("Test User", "test@email.com", "Password123!");
        var responseDto = new AuthResponseDto(Guid.NewGuid(), "Test User", "test@email.com", "fake-jwt-token");

        _authServiceMock.Setup(s => s.RegisterAsync(dto)).ReturnsAsync(responseDto);

        var result = await _controller.Register(dto);

        var okResult = Assert.IsType<OkObjectResult>(result.Result);
        var value = Assert.IsType<AuthResponseDto>(okResult.Value);
        Assert.Equal("test@email.com", value.Email);
    }

    [Fact]
    public async Task Login_ReturnsOk_WhenCredentialsAreValid()
    {
        var dto = new LoginDto("test@email.com", "Password123!");
        var responseDto = new AuthResponseDto(Guid.NewGuid(), "Test User", "test@email.com", "fake-jwt-token");

        _authServiceMock.Setup(s => s.LoginAsync(dto)).ReturnsAsync(responseDto);

        var result = await _controller.Login(dto);

        var okResult = Assert.IsType<OkObjectResult>(result.Result);
        var value = Assert.IsType<AuthResponseDto>(okResult.Value);
        Assert.Equal("fake-jwt-token", value.Token);
    }
}