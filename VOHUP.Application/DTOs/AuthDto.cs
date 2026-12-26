namespace VOHUP.Application.DTOs;

public record RegisterDto(string Name, string Email, string Password);
public record LoginDto(string Email, string Password);
public record AuthResponseDto(Guid Id, string Name, string Email, string Token);