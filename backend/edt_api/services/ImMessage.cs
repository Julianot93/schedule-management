using AutoMapper;
using edt_api.config;
using edt_api.dtos;
using edt_api.models;
using Microsoft.EntityFrameworkCore;

namespace edt_api.services;

public class ImMessage : IMessage
{
    private readonly AppDbContext _db;
    private readonly IMapper _mapper;

    public ImMessage(AppDbContext db, IMapper mapper)
    {
        _db = db;
        _mapper = mapper;
    }

    public async Task<IEnumerable<MessageDto>> GetMessagesByEnseignantAsync(string enseignantId)
    {
        var messages = await _db.Messages
            .AsNoTracking()
            .Where(m => m.enseignantId == enseignantId && !m.IsDeleted)
            .Include(m => m.responsable)
            .Include(m => m.enseignant)
            .OrderByDescending(m => m.dateMes)
            .ToListAsync();

        return messages.Select(m => new MessageDto(
            m.idMes,
            m.dateMes,
            m.texte,
            m.statusMes,
            m.type,
            m.edtId,
            m.reason,
            m.cancellationDate,
            m.enseignantId ?? "",
            m.enseignant?.nom ?? "",
            m.enseignant?.prenom ?? "",
            m.responsableId ?? ""
        ));
    }

    public async Task<IEnumerable<MessageDto>> GetMessagesByResponsableAsync(string responsableId)
    {
        var messages = await _db.Messages
            .AsNoTracking()
            .Where(m => m.responsableId == responsableId && !m.IsDeleted)
            .Include(m => m.responsable)
            .Include(m => m.enseignant)
            .OrderByDescending(m => m.dateMes)
            .ToListAsync();

        return messages.Select(m => new MessageDto(
            m.idMes,
            m.dateMes,
            m.texte,
            m.statusMes,
            m.type,
            m.edtId,
            m.reason,
            m.cancellationDate,
            m.enseignantId ?? "",
            m.enseignant?.nom ?? "",
            m.enseignant?.prenom ?? "",
            m.responsableId ?? ""
        ));
    }

    public async Task<MessageDto?> GetByIdAsync(string id)
    {
        var m = await _db.Messages
            .AsNoTracking()
            .Where(m => m.idMes == id && !m.IsDeleted)
            .Include(m => m.responsable)
            .Include(m => m.enseignant)
            .FirstOrDefaultAsync();

        if (m == null) return null;

        return new MessageDto(
            m.idMes,
            m.dateMes,
            m.texte,
            m.statusMes,
            m.type,
            m.edtId,
            m.reason,
            m.cancellationDate,
            m.enseignantId ?? "",
            m.enseignant?.nom ?? "",
            m.enseignant?.prenom ?? "",
            m.responsableId ?? ""
        );
    }

    public async Task<MessageDto> CreateAsync(CreateMessageDto dto)
    {
        var message = new Message
        {
            dateMes = DateTime.UtcNow,
            texte = dto.texte,
            statusMes = "unread",
            type = dto.type,
            edtId = dto.edtId,
            reason = dto.reason,
            cancellationDate = dto.cancellationDate,
            enseignantId = dto.enseignantId,
            responsableId = dto.responsableId
        };

        _db.Messages.Add(message);
        await _db.SaveChangesAsync();

        return new MessageDto(
            message.idMes,
            message.dateMes,
            message.texte,
            message.statusMes,
            message.type,
            message.edtId,
            message.reason,
            message.cancellationDate,
            message.enseignantId ?? "",
            "",
            "",
            message.responsableId ?? ""
        );
    }

    public async Task<MessageDto> CreateCancellationAsync(CancelCourseDto dto)
    {
        // Find the EDT entry
        var edt = await _db.Edts
            .Include(e => e.matiere)
            .FirstOrDefaultAsync(e => e.numEd == dto.edtId);
        if (edt == null)
            throw new ArgumentException("Cours non trouvé");

        // Find the admin (responsable) for this EDT
        var responsableId = edt.responsableId;
        
        // If no responsable on EDT, get the first admin
        if (string.IsNullOrEmpty(responsableId))
        {
            var admin = await _db.Responsables.FirstOrDefaultAsync(r => !r.IsDeleted);
            if (admin != null) responsableId = admin.idUt;
        }

        var message = new Message
        {
            dateMes = DateTime.UtcNow,
            texte = $"Annulation de cours : {edt.matiere?.nomMat ?? "Matière inconnue"} du {edt.jour:dd/MM/yyyy} ({edt.hDeb:HH:mm}-{edt.hFin:HH:mm})",
            statusMes = "unread",
            type = "cancellation",
            edtId = dto.edtId,
            reason = dto.reason,
            cancellationDate = edt.jour.ToDateTime(TimeOnly.MinValue),
            enseignantId = !string.IsNullOrEmpty(dto.enseignantId) ? dto.enseignantId : edt.enseignantId,
            responsableId = responsableId ?? ""
        };
        message.expediteurId = message.enseignantId;
        message.destinataireId = message.responsableId;

        _db.Messages.Add(message);

        // Cancel the EDT entry (mark as cancelled)
        edt.disponibilite = "cancelled";
        edt.type = "Annulé";

        await _db.SaveChangesAsync();

        return new MessageDto(
            message.idMes,
            message.dateMes,
            message.texte,
            message.statusMes,
            message.type,
            message.edtId,
            message.reason,
            message.cancellationDate,
            message.enseignantId ?? "",
            "",
            "",
            message.responsableId ?? ""
        );
    }

    public async Task<bool> MarkAsReadAsync(string id)
    {
        var message = await _db.Messages.FirstOrDefaultAsync(m => m.idMes == id && !m.IsDeleted);
        if (message == null) return false;

        message.statusMes = "read";
        await _db.SaveChangesAsync();
        return true;
    }

    public async Task<bool> MarkAsProcessedAsync(string id)
    {
        var message = await _db.Messages.FirstOrDefaultAsync(m => m.idMes == id && !m.IsDeleted);
        if (message == null) return false;

        message.statusMes = "processed";
        await _db.SaveChangesAsync();
        return true;
    }

    // ============================================================
    // Messagerie unifiée Admin / Responsable / Enseignant
    // Règles : Admin↔(Responsable, Enseignant), Responsable↔(Admin, Enseignant),
    // Enseignant↔(Admin, Responsable). Aucun échange dans la même catégorie.
    // ============================================================

    private static string RoleCategory(Utilisateur? u)
    {
        if (u == null) return string.Empty;
        var r = (u.role ?? string.Empty).Trim();
        if (r.Equals("Admin", StringComparison.OrdinalIgnoreCase)) return "Admin";
        if (r.Contains("responsable", StringComparison.OrdinalIgnoreCase)) return "Responsable";
        if (r.Contains("enseignant", StringComparison.OrdinalIgnoreCase)) return "Enseignant";

        // Repli sur le type concret TPH
        return u switch
        {
            Administrateur => "Admin",
            Enseignant => "Enseignant",
            Responsable => "Responsable",
            _ => string.Empty
        };
    }

    private static bool CanMessage(string senderCategory, string destCategory)
    {
        return (senderCategory, destCategory) switch
        {
            ("Admin", "Responsable") => true,
            ("Admin", "Enseignant") => true,
            ("Responsable", "Admin") => true,
            ("Responsable", "Enseignant") => true,
            ("Enseignant", "Admin") => true,
            ("Enseignant", "Responsable") => true,
            _ => false
        };
    }

    private static bool IsParticipant(Message m, string userId)
        => m.expediteurId == userId || m.destinataireId == userId
           || m.enseignantId == userId || m.responsableId == userId;

    private static string? EffectiveExpediteur(Message m) => m.expediteurId ?? m.enseignantId;
    private static string? EffectiveDestinataire(Message m) => m.destinataireId ?? m.responsableId;

    private static string FullName(Utilisateur? u)
        => u == null ? string.Empty : $"{u.prenom} {u.nom}".Trim();

    private static MessageThreadDto ToThreadDto(Message m, string userId, Dictionary<string, Utilisateur> users)
    {
        var expId = EffectiveExpediteur(m);
        var destId = EffectiveDestinataire(m);
        users.TryGetValue(expId ?? string.Empty, out var expUser);
        users.TryGetValue(destId ?? string.Empty, out var destUser);
        return new MessageThreadDto
        {
            idMes = m.idMes,
            dateMes = m.dateMes,
            texte = m.texte,
            statusMes = m.statusMes,
            type = m.type,
            edtId = m.edtId,
            reason = m.reason,
            cancellationDate = m.cancellationDate,
            expediteurId = expId,
            expediteurNom = FullName(expUser),
            expediteurRole = expUser?.role ?? string.Empty,
            destinataireId = destId,
            destinataireNom = FullName(destUser),
            destinataireRole = destUser?.role ?? string.Empty,
            isOutbound = expId == userId
        };
    }

    public async Task<string> GetRoleCategoryAsync(string userId)
    {
        var user = await _db.Utilisateurs.AsNoTracking().FirstOrDefaultAsync(u => u.idUt == userId);
        return RoleCategory(user);
    }

    public async Task<IEnumerable<MessageThreadDto>> GetMyMessagesAsync(string userId)
    {
        var messages = await _db.Messages
            .AsNoTracking()
            .Where(m => m.expediteurId == userId || m.destinataireId == userId
                        || m.enseignantId == userId || m.responsableId == userId)
            .OrderByDescending(m => m.dateMes)
            .ToListAsync();

        var ids = messages
            .SelectMany(m => new[] { EffectiveExpediteur(m), EffectiveDestinataire(m) })
            .Where(id => !string.IsNullOrEmpty(id))
            .Select(id => id!)
            .Distinct()
            .ToList();

        var users = ids.Count == 0
            ? new Dictionary<string, Utilisateur>()
            : await _db.Utilisateurs.AsNoTracking()
                .Where(u => ids.Contains(u.idUt))
                .ToDictionaryAsync(u => u.idUt);

        return messages.Select(m => ToThreadDto(m, userId, users)).ToList();
    }

    public async Task<MessagePeersResponseDto> GetPeersAsync(string userId)
    {
        var me = await _db.Utilisateurs.AsNoTracking().FirstOrDefaultAsync(u => u.idUt == userId);
        var myCategory = RoleCategory(me);

        var allowed = myCategory switch
        {
            "Admin" => new HashSet<string> { "Responsable", "Enseignant" },
            "Responsable" => new HashSet<string> { "Admin", "Enseignant" },
            "Enseignant" => new HashSet<string> { "Admin", "Responsable" },
            _ => new HashSet<string>()
        };

        var candidates = await _db.Utilisateurs.AsNoTracking()
            .Where(u => u.idUt != userId)
            .ToListAsync();

        var peersUsers = candidates
            .Where(u => allowed.Contains(RoleCategory(u)))
            .OrderBy(u => u.nom)
            .ThenBy(u => u.prenom)
            .ToList();

        var peerIds = peersUsers.Select(u => u.idUt).ToList();
        var emails = peerIds.Count == 0
            ? new Dictionary<string, string>()
            : (await _db.Authentifications.AsNoTracking()
                .Where(a => peerIds.Contains(a.utilisateurId))
                .Select(a => new { a.utilisateurId, a.email })
                .ToListAsync())
                .GroupBy(a => a.utilisateurId)
                .ToDictionary(g => g.Key, g => g.First().email);

        return new MessagePeersResponseDto
        {
            myRole = me?.role ?? string.Empty,
            myCategory = myCategory,
            peers = peersUsers.Select(u => new MessagePeerDto
            {
                id = u.idUt,
                nom = u.nom,
                prenom = u.prenom,
                role = u.role ?? string.Empty,
                email = emails.TryGetValue(u.idUt, out var email) ? email : null
            }).ToList()
        };
    }

    public async Task<MessageThreadDto> SendMessageAsync(string expediteurId, SendMessageDto dto)
    {
        if (string.IsNullOrWhiteSpace(dto.texte))
            throw new ArgumentException("Le texte du message est requis.");
        if (string.IsNullOrWhiteSpace(dto.destinataireId))
            throw new ArgumentException("Le destinataire est requis.");

        var sender = await _db.Utilisateurs.AsNoTracking().FirstOrDefaultAsync(u => u.idUt == expediteurId)
            ?? throw new ArgumentException("Expéditeur introuvable.");
        var dest = await _db.Utilisateurs.AsNoTracking().FirstOrDefaultAsync(u => u.idUt == dto.destinataireId)
            ?? throw new ArgumentException("Destinataire introuvable.");

        var senderCategory = RoleCategory(sender);
        var destCategory = RoleCategory(dest);
        if (!CanMessage(senderCategory, destCategory))
            throw new InvalidOperationException("Vous ne pouvez pas envoyer de message à cet utilisateur. Les enseignants communiquent uniquement avec l'administration et les responsables, et chaque rôle ne peut pas écrire à ses pairs.");

        var type = string.IsNullOrWhiteSpace(dto.type) ? "general" : dto.type.Trim();
        if (type.Length > 20)
            throw new ArgumentException("Le type de message est invalide.");

        string? enseignantId = senderCategory == "Enseignant" ? expediteurId
            : destCategory == "Enseignant" ? dto.destinataireId : null;
        string? responsableId = senderCategory is "Admin" or "Responsable" ? expediteurId
            : destCategory is "Admin" or "Responsable" ? dto.destinataireId : null;

        var message = new Message
        {
            dateMes = DateTime.UtcNow,
            texte = dto.texte.Trim(),
            statusMes = "unread",
            type = type,
            edtId = dto.edtId,
            reason = dto.reason,
            cancellationDate = dto.cancellationDate,
            enseignantId = enseignantId,
            responsableId = responsableId,
            expediteurId = expediteurId,
            destinataireId = dto.destinataireId
        };

        _db.Messages.Add(message);
        await _db.SaveChangesAsync();

        var users = new Dictionary<string, Utilisateur>
        {
            [sender.idUt] = sender,
            [dest.idUt] = dest
        };
        return ToThreadDto(message, expediteurId, users);
    }

    public async Task<bool> MarkAsReadAsync(string id, string userId)
    {
        var message = await _db.Messages.FirstOrDefaultAsync(m => m.idMes == id && !m.IsDeleted);
        if (message == null) return false;
        if (!IsParticipant(message, userId))
            throw new InvalidOperationException("Vous n'êtes pas participant à cette conversation.");

        message.statusMes = "read";
        await _db.SaveChangesAsync();
        return true;
    }

    public async Task<bool> MarkAsProcessedAsync(string id, string userId, string userCategory)
    {
        var message = await _db.Messages.FirstOrDefaultAsync(m => m.idMes == id && !m.IsDeleted);
        if (message == null) return false;
        if (!IsParticipant(message, userId))
            throw new InvalidOperationException("Vous n'êtes pas participant à cette conversation.");
        if (userCategory is not ("Admin" or "Responsable"))
            throw new InvalidOperationException("Seuls l'administration et les responsables peuvent marquer un message comme traité.");

        message.statusMes = "processed";
        await _db.SaveChangesAsync();
        return true;
    }

    public async Task<bool> IsParticipantAsync(string id, string userId)
    {
        var message = await _db.Messages.AsNoTracking().FirstOrDefaultAsync(m => m.idMes == id && !m.IsDeleted);
        return message != null && IsParticipant(message, userId);
    }

    public async Task<bool> DeleteAsync(string id, string userId)
    {
        var message = await _db.Messages.FirstOrDefaultAsync(m => m.idMes == id && !m.IsDeleted);
        if (message == null) return false;
        if (!IsParticipant(message, userId))
            throw new InvalidOperationException("Vous n'êtes pas participant à cette conversation.");

        message.IsDeleted = true;
        message.DeletedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync();
        return true;
    }
}