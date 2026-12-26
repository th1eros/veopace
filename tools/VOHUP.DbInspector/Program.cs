using Microsoft.Data.Sqlite;

var databasePath = Path.GetFullPath(
    Path.Combine(
        Directory.GetCurrentDirectory(),
        "VOHUP.Api",
        "VOHUP.db"
    )
);

if (!File.Exists(databasePath))
{
    Console.WriteLine($"Banco não encontrado: {databasePath}");
    return;
}

var connectionString = new SqliteConnectionStringBuilder
{
    DataSource = databasePath,
    Mode = SqliteOpenMode.ReadOnly
}.ToString();

await using var connection = new SqliteConnection(connectionString);
await connection.OpenAsync();

var tables = new[]
{
    "Users",
    "Workouts",
    "WorkoutSessions",
    "PersonalRecords",
    "Routes",
    "RunnerProfiles",
    "TrainingGoals",
    "Activities"
};

Console.WriteLine("=== BANCO ANALISADO ===");
Console.WriteLine(databasePath);

foreach (var table in tables)
{
    Console.WriteLine($"\n=== ESTRUTURA: {table} ===");

    await using (var command = connection.CreateCommand())
    {
        command.CommandText = $"PRAGMA table_info(\"{table}\");";

        await using var reader = await command.ExecuteReaderAsync();

        var found = false;

        while (await reader.ReadAsync())
        {
            found = true;

            Console.WriteLine(
                $"Coluna: {reader.GetString(1)} | Tipo: {reader.GetString(2)} | Obrigatória: {reader.GetInt32(3)} | Chave primária: {reader.GetInt32(5)}"
            );
        }

        if (!found)
            Console.WriteLine("Tabela não encontrada ou sem colunas.");
    }

    Console.WriteLine($"\n=== REGISTROS: {table} ===");

    await using (var command = connection.CreateCommand())
    {
        command.CommandText = $"SELECT COUNT(*) FROM \"{table}\";";

        try
        {
            Console.WriteLine(await command.ExecuteScalarAsync());
        }
        catch (SqliteException)
        {
            Console.WriteLine("Tabela não encontrada.");
        }
    }

    Console.WriteLine($"\n=== CHAVES ESTRANGEIRAS: {table} ===");

    await using (var command = connection.CreateCommand())
    {
        command.CommandText = $"PRAGMA foreign_key_list(\"{table}\");";

        await using var reader = await command.ExecuteReaderAsync();

        var found = false;

        while (await reader.ReadAsync())
        {
            found = true;

            Console.WriteLine(
                $"Tabela relacionada: {reader.GetString(2)} | Coluna local: {reader.GetString(3)} | Coluna relacionada: {reader.GetString(4)} | Exclusão: {reader.GetString(6)}"
            );
        }

        if (!found)
            Console.WriteLine("Nenhuma chave estrangeira.");
    }
}

Console.WriteLine("\n=== INSPEÇÃO CONCLUÍDA ===");