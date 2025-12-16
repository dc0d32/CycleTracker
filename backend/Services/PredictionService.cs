using CycleTracker.API.Models;

namespace CycleTracker.API.Services;

public class PredictionService
{
    public List<DateOnly> PredictNextCycles(List<CycleEntry> entries, int numberOfCyclesToPredict = 12)
    {
        if (entries == null || !entries.Any())
        {
            return new List<DateOnly>();
        }

        var sortedEntries = entries.OrderBy(e => e.Date).ToList();
        var cycleStarts = new List<DateOnly>();

        // Identify cycle starts
        // A start is a day with flow where the previous day had no flow (or no entry)
        // For simplicity, let's assume if there's a gap of > 7 days, it's a new cycle.
        
        // We need to group consecutive days.
        // But actually, we just need the FIRST day of a period block.
        
        for (int i = 0; i < sortedEntries.Count; i++)
        {
            var current = sortedEntries[i];
            // Only consider Light flow or heavier for cycle detection (exclude None and Spotting)
            if (current.Flow < FlowVolume.Light) continue;

            bool isStart = false;
            if (i == 0)
            {
                isStart = true;
            }
            else
            {
                var prev = sortedEntries[i - 1];
                // If previous entry was more than a few days ago, this is a new cycle start.
                // Or if previous entry was yesterday but had NO flow (if we stored no flow entries, but we might filter them out).
                // Let's assume we only pass entries with Flow > 0.
                
                int daysDiff = current.Date.DayNumber - prev.Date.DayNumber;
                if (daysDiff > 5) // 5 days gap implies new cycle
                {
                    isStart = true;
                }
            }

            if (isStart)
            {
                cycleStarts.Add(current.Date);
            }
        }

        if (!cycleStarts.Any()) return new List<DateOnly>();

        // Calculate average cycle length
        double avgLength = 28;
        if (cycleStarts.Count > 1)
        {
            var lengths = new List<int>();
            for (int i = 1; i < cycleStarts.Count; i++)
            {
                lengths.Add(cycleStarts[i].DayNumber - cycleStarts[i - 1].DayNumber);
            }
            // Filter out outliers? Maybe later.
            avgLength = lengths.Average();
        }

        var predictions = new List<DateOnly>();
        var lastStart = cycleStarts.Last();
        var today = DateOnly.FromDateTime(DateTime.UtcNow);

        for (int i = 1; i <= numberOfCyclesToPredict; i++)
        {
            int daysToAdd = (int)Math.Round(avgLength * i);
            var predictedDate = lastStart.AddDays(daysToAdd);
            // Only include predictions that are today or in the future
            if (predictedDate >= today)
            {
                predictions.Add(predictedDate);
            }
        }

        return predictions;
    }
}
