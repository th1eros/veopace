using Xunit;

namespace VOHUP.Infrastructure.Tests.Importers;

public sealed class FitFactAttribute : FactAttribute
{
    public FitFactAttribute()
    {
        if (string.IsNullOrWhiteSpace(Environment.GetEnvironmentVariable("VOHUP_FIT_TEST_FILE")))
            Skip = "VOHUP_FIT_TEST_FILE not set.";
    }
}
