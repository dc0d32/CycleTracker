using Microsoft.EntityFrameworkCore;
using CycleTracker.API.Models;

namespace CycleTracker.API.Data;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

    public DbSet<CycleEntry> CycleEntries { get; set; }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);
        
        modelBuilder.Entity<CycleEntry>()
            .HasIndex(e => new { e.UserId, e.Date })
            .IsUnique();
    }
}
