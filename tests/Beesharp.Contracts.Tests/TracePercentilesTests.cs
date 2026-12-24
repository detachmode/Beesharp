using Beesharp.Contracts;

namespace Beesharp.Contracts.Tests;

public class TracePercentilesTests
{
    private static TraceSpanDto Span(int n) =>
        new($"trace{n}", "span", null, "payments", "POST /charge", "server", 0, n);

    private static TraceFetchDto Fetch(int n) =>
        new($"trace{n}", n, TraceFetchStatus.Found, null, 1, 1, [], DateTimeOffset.UnixEpoch);

    private static CallFact Call(int n) =>
        new(n, n, 0, 0, 0, 0, 0, n, 200, 0, null, "POST /charge", null, "POST /charge", "POST", "shop", null,
            TraceId: $"trace{n}", SpanId: "span");

    [Fact]
    public void Percentiles_use_all_successful_calls_but_jump_only_to_the_nearest_saved_span()
    {
        var calls = Enumerable.Range(1, 100).Select(Call).Append(Call(500) with { Error = "failed" }).ToList();
        var result = TracePercentiles.Build("trace48", "span", calls, [Span(48), Span(100)], [Fetch(48), Fetch(100)])!;
        Assert.False(result.SavedSpansOnly);
        Assert.Equal(100, result.Count);
        Assert.Equal([50d, 95d, 99d], result.Points.Select(p => p.DurationMs));
        Assert.Equal([48, 100, 100], result.Points.Select(p => p.Example!.Sequence));
    }

    [Fact]
    public void Bare_client_methods_compare_only_the_same_path_and_destination()
    {
        static TraceSpanDto Post(int n, string url) => Span(n) with
        {
            Name = "POST", Kind = "client",
            Attributes = new Dictionary<string, string> { ["http.request.method"] = "POST", ["url.full"] = url }
        };
        var result = TracePercentiles.Build("trace1", "span", [],
            [Post(1, "http://localhost:5293/refund?order=1"), Post(2, "http://localhost:5293/refund"),
             Post(3, "http://localhost:5293/pay"), Post(4, "http://localhost:5294/refund")], [Fetch(1), Fetch(2)])!;
        Assert.Equal("POST /refund", result.Endpoint);
        Assert.Equal(2, result.Count);
    }

    [Fact]
    public void Downstream_comparisons_isolate_service_and_kind_and_match_route_templates()
    {
        var tags = new Dictionary<string, string> { ["http.request.method"] = "GET", ["http.route"] = "/order/{id}" };
        var first = Span(1) with { Name = "GET /order/1", Attributes = tags };
        var second = Span(2) with { Name = "GET /order/2", Attributes = tags };
        var result = TracePercentiles.Build("trace1", "span", [],
            [first, second, first with { Service = "other" }, second with { Kind = "client" }], [Fetch(1), Fetch(2)])!;
        Assert.True(result.SavedSpansOnly);
        Assert.Equal(2, result.Count);
        Assert.Equal("GET /order/{id}", result.Endpoint);
        Assert.Equal(2, result.Points.Last().Example!.Sequence);
    }

    [Fact]
    public void No_successful_example_does_not_link_to_a_failed_call()
    {
        var failed = Call(2) with { Error = "timeout" };
        var result = TracePercentiles.Build("trace2", "span", [Call(1), failed], [Span(2)], [Fetch(2)])!;
        Assert.All(result.Points, p => Assert.Null(p.Example));
        var fallback = TracePercentiles.Build("trace2", "span", [failed], [Span(2)], [Fetch(2)])!;
        Assert.True(fallback.FailuresOnly);
        Assert.Equal(2, fallback.Points[0].Example!.Sequence);
    }

    [Fact]
    public void Recorded_calls_do_not_link_to_conflicting_span_kinds()
    {
        var result = TracePercentiles.Build("trace1", "span", [Call(1), Call(2)],
            [Span(1), Span(2) with { Kind = "client" }], [Fetch(1), Fetch(2)])!;
        Assert.Equal(1, result.Count);
        Assert.All(result.Points, p => Assert.Equal(1, p.Example!.Sequence));
    }

    [Fact]
    public void Same_endpoint_in_another_entry_step_visit_or_call_position_is_not_an_example()
    {
        var calls = new[] { Call(1), Call(2), Call(3) with { Entry = 1 }, Call(4) with { Step = 1 },
            Call(5) with { Rep = 1 }, Call(6) with { Sequence = 1, TraceId = "trace1", SpanId = "again", OffsetMs = 10 } };
        var result = TracePercentiles.Build("trace1", "span", calls, Enumerable.Range(1, 5).Select(Span).ToList(),
            Enumerable.Range(1, 5).Select(Fetch).ToList())!;
        Assert.Equal(2, result.Count);
        Assert.Equal(2, result.Points.Last().Example!.Sequence);
    }

    [Fact]
    public void Downstream_matches_call_context_parent_and_sibling_visit_even_without_the_call_span()
    {
        var spans = new List<TraceSpanDto>();
        foreach (var n in Enumerable.Range(1, 5))
        {
            spans.Add(Span(n) with { SpanId = "parent", ParentSpanId = "span", Name = n == 4 ? "refund" : "charge" });
            spans.Add(Span(n) with { SpanId = "first", ParentSpanId = "parent", Name = "query", DurationMs = 90 });
            spans.Add(Span(n) with { SpanId = "second", ParentSpanId = "parent", Name = "query", StartUnixNanos = 10 });
        }
        var result = TracePercentiles.Build("trace1", "second",
            [Call(1), Call(2), Call(3) with { Entry = 1 }, Call(4), Call(5) with { Step = 1 }],
            spans, Enumerable.Range(1, 5).Select(Fetch).ToList())!;
        Assert.Equal(2, result.Count);
        Assert.Equal(2, result.Points.Last().DurationMs);
        Assert.All(result.Points, p => Assert.Equal("second", p.Example!.SpanId));
    }
}
