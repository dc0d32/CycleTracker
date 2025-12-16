using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using CycleTracker.API.Data;
using CycleTracker.API.Models;
using CycleTracker.API.Services;
using System.Security.Claims;

namespace CycleTracker.API.Controllers;

[Authorize]
[ApiController]
[Route("api/[controller]")]
public class CycleController : ControllerBase
{
    private readonly AppDbContext _context;
    private readonly PredictionService _predictionService;

    public CycleController(AppDbContext context, PredictionService predictionService)
    {
        _context = context;
        _predictionService = predictionService;
    }

    private string GetUserId()
    {
        return User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? User.FindFirst("sub")?.Value ?? throw new Exception("User ID not found");
    }

    [HttpGet]
    public async Task<ActionResult<IEnumerable<CycleEntry>>> GetEntries([FromQuery] int year)
    {
        var userId = GetUserId();
        var query = _context.CycleEntries.Where(e => e.UserId == userId);
        
        if (year > 0)
        {
            // Simple year filtering, though DateOnly comparison in SQLite might need care depending on provider version, 
            // but EF Core 9 handles DateOnly well.
            query = query.Where(e => e.Date.Year == year);
        }

        return await query.OrderBy(e => e.Date).ToListAsync();
    }

    [HttpPost]
    public async Task<ActionResult<CycleEntry>> UpsertEntry(CycleEntryDto dto)
    {
        var userId = GetUserId();
        var existing = await _context.CycleEntries
            .FirstOrDefaultAsync(e => e.UserId == userId && e.Date == dto.Date);

        if (existing != null)
        {
            existing.Flow = dto.Flow;
            existing.Notes = dto.Notes;
            if (dto.Flow == FlowVolume.None && string.IsNullOrEmpty(dto.Notes))
            {
                _context.CycleEntries.Remove(existing);
            }
        }
        else
        {
            if (dto.Flow != FlowVolume.None || !string.IsNullOrEmpty(dto.Notes))
            {
                var entry = new CycleEntry
                {
                    UserId = userId,
                    Date = dto.Date,
                    Flow = dto.Flow,
                    Notes = dto.Notes
                };
                _context.CycleEntries.Add(entry);
            }
        }

        await _context.SaveChangesAsync();
        return Ok();
    }

    [HttpGet("predictions")]
    public async Task<ActionResult<IEnumerable<DateOnly>>> GetPredictions()
    {
        var userId = GetUserId();
        // Get all entries to calculate accurate average
        var entries = await _context.CycleEntries
            .Where(e => e.UserId == userId && e.Flow > FlowVolume.None)
            .ToListAsync();

        var predictions = _predictionService.PredictNextCycles(entries);
        return Ok(predictions);
    }
}

public class CycleEntryDto
{
    public DateOnly Date { get; set; }
    public FlowVolume Flow { get; set; }
    public string? Notes { get; set; }
}
