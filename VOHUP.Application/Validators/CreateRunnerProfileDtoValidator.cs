
using FluentValidation;
using VOHUP.Application.DTOs;

namespace VOHUP.Application.Validators;

public class CreateRunnerProfileDtoValidator : AbstractValidator<CreateRunnerProfileDto>
{
    public CreateRunnerProfileDtoValidator()
    {
        RuleFor(x => x.BirthDate)
            .Must(date => !date.HasValue || date.Value.Date <= DateTime.UtcNow.Date)
            .WithMessage("A data de nascimento não pode estar no futuro.");

        RuleFor(x => x.WeightKg)
            .InclusiveBetween(20, 300)
            .WithMessage("O peso deve estar entre 20 e 300 kg.");

        RuleFor(x => x.HeightCm)
            .InclusiveBetween(100, 250)
            .WithMessage("A altura deve estar entre 100 e 250 cm.");

        RuleFor(x => x.MaxHeartRate)
            .InclusiveBetween(60, 250)
            .WithMessage("A frequência cardíaca máxima deve estar entre 60 e 250 bpm.");

        RuleFor(x => x.AnaerobicThresholdHr)
            .GreaterThan(0)
            .LessThan(x => x.MaxHeartRate)
            .When(x => x.AnaerobicThresholdHr.HasValue)
            .WithMessage("A frequência cardíaca do limiar deve ser positiva e inferior à frequência cardíaca máxima.");

        RuleFor(x => x.ZoneMethod)
            .Equal("maxHr")
            .WithMessage("O método de zonas informado não é suportado.");
    }
}
