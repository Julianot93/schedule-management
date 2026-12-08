using edt_api.config;
using edt_api.models;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace edt_api.seed;

public class AdminSeeder
{
    public static async Task SeedAsync(IServiceProvider services)
    {
        using var scope = services.CreateScope();
        var context = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var passwordHasher = new PasswordHasher<Utilisateur>();
        
        if (await context.Utilisateurs.AnyAsync(u => u.role == "Admin"))
        {
            await SeedAuditLogsAsync(context);
            await SeedMockMessagesAsync(context);
            return;
        }

        var res = new Administrateur
        {
            nom = "ADMIN",
            prenom = "Admin admin",
            telephone = "+261345416063",
            adresse = "paris",
            genre = "Masculin",
            role = "Admin",
        };
        
        context.Administrateurs.Add(res);
        await context.SaveChangesAsync();

        var hasher = new PasswordHasher<Utilisateur>();
        string hashedPass = hasher.HashPassword(res, "Admin@134");

        var auth = new Authentification
        {
            email = "admin@gmail.com",
            mdp = hashedPass,
            utilisateurId = res.idUt,
            isActive = true
        };
        
        context.Authentifications.Add(auth);
        await context.SaveChangesAsync();

        await SeedAuditLogsAsync(context);
        await SeedMockMessagesAsync(context);
    }

    private static async Task SeedAuditLogsAsync(AppDbContext context)
    {
        if (await context.AuditLogs.AnyAsync())
            return;

        var adminId = await context.Utilisateurs
            .Where(u => u.role == "Admin")
            .Select(u => u.idUt)
            .FirstOrDefaultAsync();

        if (string.IsNullOrEmpty(adminId))
            return;

        var logs = new List<AuditLog>
        {
            new AuditLog
            {
                userId = adminId,
                userName = "Admin Admin",
                userRole = "Admin",
                action = "Connexion",
                entityType = "Utilisateur",
                entityId = adminId,
                oldValues = null,
                newValues = "Connexion réussie",
                ipAddress = "127.0.0.1",
                createdAt = DateTime.UtcNow.AddHours(-2)
            },
            new AuditLog
            {
                userId = adminId,
                userName = "Admin Admin",
                userRole = "Admin",
                action = "Création",
                entityType = "Utilisateur",
                entityId = Guid.NewGuid().ToString(),
                oldValues = null,
                newValues = "Nouvel enseignant créé",
                ipAddress = "127.0.0.1",
                createdAt = DateTime.UtcNow.AddHours(-1)
            },
            new AuditLog
            {
                userId = adminId,
                userName = "Admin Admin",
                userRole = "Admin",
                action = "Modification",
                entityType = "Utilisateur",
                entityId = Guid.NewGuid().ToString(),
                oldValues = "{\"role\":\"Enseignant\",\"status\":\"Inactif\"}",
                newValues = "{\"role\":\"Enseignant\",\"status\":\"Actif\"}",
                ipAddress = "127.0.0.1",
                createdAt = DateTime.UtcNow.AddMinutes(-30)
            },
            new AuditLog
            {
                userId = adminId,
                userName = "Admin Admin",
                userRole = "Admin",
                action = "Suppression",
                entityType = "Matière",
                entityId = Guid.NewGuid().ToString(),
                oldValues = "Mathématiques",
                newValues = null,
                ipAddress = "127.0.0.1",
                createdAt = DateTime.UtcNow.AddMinutes(-10)
            },
            new AuditLog
            {
                userId = adminId,
                userName = "Admin Admin",
                userRole = "Admin",
                action = "Déconnexion",
                entityType = "Utilisateur",
                entityId = adminId,
                oldValues = null,
                newValues = "Déconnexion réussie",
                ipAddress = "127.0.0.1",
                createdAt = DateTime.UtcNow.AddMinutes(-5)
            },
        };

        context.AuditLogs.AddRange(logs);
        await context.SaveChangesAsync();
    }

    private static async Task SeedMockMessagesAsync(AppDbContext context)
    {
        if (await context.Messages.AnyAsync())
            return;

        // Get admin and some teachers
        var admin = await context.Utilisateurs.FirstOrDefaultAsync(u => u.role == "Admin");
        var teachers = await context.Utilisateurs.Where(u => u.role == "Enseignant").Take(3).ToListAsync();
        var activeAnne = await context.AnneeScolaires.FirstOrDefaultAsync(a => a.status == "Active");
        
        if (admin == null || !teachers.Any() || activeAnne == null)
            return;

        var edts = await context.Edts
            .Include(e => e.matiere)
            .Include(e => e.salle)
            .Include(e => e.enseignant)
            .Where(e => e.anneeId == activeAnne.idAnnee)
            .Take(5)
            .ToListAsync();

        if (!edts.Any())
            return;

        var messages = new List<Message>();
        var random = new Random();

        // Create cancellation messages
        foreach (var edt in edts.Take(3))
        {
            var teacher = edt.enseignant ?? teachers[random.Next(teachers.Count)];
            
            messages.Add(new Message
            {
                dateMes = DateTime.UtcNow.AddDays(-random.Next(1, 10)),
                texte = $"Annulation de cours : {edt.matiere?.nomMat ?? "Matière"} du {edt.jour:dd/MM/yyyy} ({edt.hDeb:HH:mm}-{edt.hFin:HH:mm})",
                statusMes = random.Next(0, 2) == 0 ? "unread" : "read",
                type = "cancellation",
                edtId = edt.numEd,
                reason = new[] { 
                    "Maladie soudaine", 
                    "Empêchement familial urgent", 
                    "Problème de transport",
                    "Rendez-vous médical imprévu"
                }[random.Next(4)],
                cancellationDate = edt.jour.ToDateTime(TimeOnly.MinValue),
                enseignantId = teacher.idUt,
                responsableId = admin.idUt
            });
        }

        // Create general messages
        var generalMessages = new[]
        {
            "Demande de renseignements sur le planning de la semaine prochaine.",
            "Signalement d'un problème de salle pour le cours de mardi.",
            "Confirmation de présence pour la réunion pédagogique.",
            "Question sur les horaires d'examen."
        };

        foreach (var msg in generalMessages)
        {
            var teacher = teachers[random.Next(teachers.Count)];
            messages.Add(new Message
            {
                dateMes = DateTime.UtcNow.AddDays(-random.Next(1, 15)),
                texte = msg,
                statusMes = random.Next(0, 2) == 0 ? "unread" : "read",
                type = "general",
                enseignantId = teacher.idUt,
                responsableId = admin.idUt
            });
        }

        context.Messages.AddRange(messages);
        await context.SaveChangesAsync();
    }
}