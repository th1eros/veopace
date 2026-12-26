namespace VOHUP.Application.DTOs;

public record ImportActivityResultDto(
    ActivityDto Activity,
    bool WasAlreadyImported
);