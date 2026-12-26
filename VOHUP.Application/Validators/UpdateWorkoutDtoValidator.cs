using FluentValidation;
using VOHUP.Application.DTOs;

namespace VOHUP.Application.Validators;

public class UpdateWorkoutDtoValidator : AbstractValidator<UpdateWorkoutDto>
{
    public UpdateWorkoutDtoValidator()
    {
        RuleFor(x => x.Name)
            .NotEmpty().WithMessage("O nome do treino é obrigatório.")
            .MaximumLength(100).WithMessage("O nome deve ter no máximo 100 caracteres.");

        RuleFor(x => x.Date)
            .NotEmpty().WithMessage("A data do treino é obrigatória.");

        RuleFor(x => x.PlannedDistanceKm)
            .GreaterThan(0).WithMessage("A distância planejada deve ser maior que zero.");

        RuleFor(x => x.PlannedDuration)
            .GreaterThan(TimeSpan.Zero).WithMessage("A duração planejada deve ser maior que zero.");
    }
}