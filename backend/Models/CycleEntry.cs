using System.ComponentModel.DataAnnotations;

namespace CycleTracker.API.Models;

public enum FlowVolume
{
    None = 0,
    Spotting = 1,
    Light = 2,
    Regular = 3,
    Heavy = 4
}

public class CycleEntry
{
    public int Id { get; set; }
    
    [Required]
    public string UserId { get; set; } = string.Empty;

    public DateOnly Date { get; set; }

    public FlowVolume Flow { get; set; }

    public string? Notes { get; set; }
}
