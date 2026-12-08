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
            m.enseignantId,
            m.enseignant?.nom ?? "",
            m.enseignant?.prenom ?? "",
            m.responsableId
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
            m.enseignantId,
            m.enseignant?.nom ?? "",
            m.enseignant?.prenom ?? "",
            m.responsableId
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
            m.enseignantId,
            m.enseignant?.nom ?? "",
            m.enseignant?.prenom ?? "",
            m.responsableId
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
            message.enseignantId,
            "",
            "",
            message.responsableId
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
            enseignantId = dto.enseignantId,
            responsableId = responsableId ?? ""
        };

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
            message.enseignantId,
            "",
            "",
            message.responsableId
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
}