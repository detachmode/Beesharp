using Beesharp.Services.Scenarios;

namespace Beesharp.Contracts;

/// <summary>Stable operation identity shared by percentile selection, child alignment and hotspots.</summary>
public readonly record struct SpanOperation(string Service, string? Kind, string Name, string Destination, string? Query)
{
    /// <summary>Identity of a span displayed in the waterfall.</summary>
    public static SpanOperation Of(TraceSpanViewDto s) => Create(s.Service, s.Kind, s.Name, s.Attributes);
    internal static SpanOperation Of(TraceSpanDto s) => Create(s.Service, s.Kind, s.Name, s.Attributes);

    private static SpanOperation Create(string service, string? kind, string name, IReadOnlyDictionary<string, string>? tags) =>
        new(service, kind, TracePercentiles.Operation(name, tags), TracePercentiles.Destination(tags),
            tags?.GetValueOrDefault("db.query.text") ?? tags?.GetValueOrDefault("db.statement"));
}

/// <summary>Match recorded calls by position within a scenario step, independent of the bee and trace IDs.</summary>
internal readonly record struct CallSite(int Entry, int Step, int Rep, string Endpoint, string? Host, string? Method, int Visit)
{
    public static Dictionary<CallFact, CallSite> Index(IReadOnlyList<CallFact> calls)
    {
        var map = EndpointGrouper.BuildMap(calls.Select(c => (c.NormalizedEndpoint, c.Host)));
        var result = new Dictionary<CallFact, CallSite>();
        var counts = new Dictionary<(int Sequence, CallSite Site), int>();
        foreach (var call in calls.OrderBy(c => c.OffsetMs).ThenBy(c => c.Id))
        {
            var site = new CallSite(call.Entry, call.Step, call.Rep, CallAnalytics.CanonicalOf(map, call),
                call.Host?.ToLowerInvariant(), call.Method?.ToUpperInvariant(), 0);
            var key = (call.Sequence, site);
            var visit = counts.GetValueOrDefault(key);
            counts[key] = visit + 1;
            result[call] = site with { Visit = visit };
        }
        return result;
    }
}

/// <summary>Intern paths within one analysis. Each ID identifies the entire parent chain, without recursive comparisons.</summary>
internal sealed class SpanPaths
{
    private readonly Dictionary<(int Parent, SpanOperation Operation, int Visit), int> paths = [];

    public int Child(int parent, SpanOperation operation, int visit = 0)
    {
        var key = (parent, operation, visit);
        if (!paths.TryGetValue(key, out var id)) paths[key] = id = paths.Count + 1;
        return id;
    }

    // Follow actual parent IDs to the nearest recorded call, even if its own span wasn't exported.
    public static IEnumerable<TraceSpanDto> Matching(TraceSpanDto selected, IReadOnlyList<TraceSpanDto> spans,
        Dictionary<CallFact, CallSite> sites, IReadOnlyList<TraceFetchDto> fetches)
    {
        var anchors = new Dictionary<(string Trace, string Span), CallSite>();
        foreach (var (call, site) in sites)
            if (call.TraceId != null && call.SpanId != null) anchors[(call.TraceId, call.SpanId)] = site;
        var entries = fetches.ToDictionary(f => f.TraceId, f => f.EntryLabel);
        var paths = new SpanPaths();
        var operation = SpanOperation.Of(selected);
        var matches = new List<(TraceSpanDto Span, CallSite? Site, string? Entry, int Path)>();
        foreach (var trace in spans.GroupBy(s => s.TraceId))
        {
            var nodes = new Dictionary<string, (TraceSpanDto Span, SpanOperation Op, int Visit)>();
            var counts = new Dictionary<(string? Parent, SpanOperation Op), int>();
            foreach (var span in trace.OrderBy(s => s.StartUnixNanos).ThenBy(s => s.SpanId, StringComparer.Ordinal))
            {
                if (nodes.ContainsKey(span.SpanId)) continue;
                var op = SpanOperation.Of(span);
                var key = (span.ParentSpanId, op);
                var visit = counts.GetValueOrDefault(key);
                counts[key] = visit + 1;
                nodes[span.SpanId] = (span, op, visit);
            }
            foreach (var node in nodes.Values)
            {
                if (node.Op != operation || anchors.ContainsKey((trace.Key, node.Span.SpanId))) continue;
                var current = node;
                var path = 0;
                CallSite? site = null;
                for (var depth = 0; depth < nodes.Count; depth++)
                {
                    path = paths.Child(path, current.Op, current.Visit);
                    var parent = current.Span.ParentSpanId;
                    if (string.IsNullOrEmpty(parent)) break;
                    if (anchors.TryGetValue((trace.Key, parent), out var anchor)) { site = anchor; break; }
                    if (!nodes.TryGetValue(parent, out current)) break;
                }
                // A disconnected branch cannot be safely assigned to a step in a recorded run.
                if (site == null && sites.Count != 0 && node.Span != selected) continue;
                matches.Add((node.Span, site, site == null ? entries.GetValueOrDefault(trace.Key) : null, path));
            }
        }
        var target = matches.FirstOrDefault(m => m.Span == selected);
        return matches.Where(m => m.Site == target.Site && m.Entry == target.Entry && m.Path == target.Path).Select(m => m.Span);
    }
}
