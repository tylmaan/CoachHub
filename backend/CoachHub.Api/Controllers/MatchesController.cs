using CoachHub.Api.Data;
using CoachHub.Api.DTOs;
using CoachHub.Api.Models;
using CoachHub.Api.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using System.Security.Claims;

namespace CoachHub.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = $"{Roles.Coach}, {Roles.AssistantCoach}, {Roles.Analyst}")]
public class MatchesController : ControllerBase
{
    private readonly IMatchService _matchservice;

    public MatchesController(IMatchService matchService)
    {
        _matchservice = matchService;
    }

    private static string? ValidateStatus(Match match)
    {
        if (match.Status is not ("Planned" or "Played"))
            return "Nieprawidłowy status meczu.";
        
        if (match.Status == "Played")
        {
            if (match.ScoreFor is null or < 0 || match.ScoreAgainst is null or < 0)
                return "Rozegrany mecz musi mieć podany wynik.";
        }
        else if (match.ScoreFor is not null || match.ScoreAgainst is not null)
        {
            return "Zaplanowany mecz nie może mieć podanego wyniku.";
        }

        return null;
    }

    private static string? ValidateDate(Match match, Match? existing = null)
    {
        if (existing is not null && existing.Date == match.Date && existing.Status == match.Status)
            return null;

        var today = DateOnly.FromDateTime(DateTime.UtcNow);

        if (match.Status == "Played" && match.Date > today)
            return "Rozegrany mecz nie może mieć daty z przyszłości.";
        
        if (match.Status == "Planned" && match.Date < today)
            return "Zaplanowany mecz musi mieć dzisiejszą lub przyszłą datę.";

        return null;
    }

    private async Task<IActionResult> UpdateNote(int id, string field, MatchNoteRequest request)
    {
        var existing = await _matchservice.GetByIdAsync(id);
        if (existing is null) return NotFound();

        var callerTeamId = User.FindFirstValue("teamId");
        if (callerTeamId is null || int.Parse(callerTeamId) != existing.TeamId) return Forbid();

        if (existing.Status != "Planned")
            return BadRequest(new[] { "Notatki można edytować tylko w zaplanowanych meczach." });
        
        if (request.Text?.Length > 4000)
            return BadRequest(new[] { "Notatka jest za długa (max. 4000 znaków)." });

        var success = await _matchservice.UpdateNoteAsync(id, field, request.Text);
        if (!success) return NotFound();

        return NoContent();
    }

    [HttpGet]
    public async Task<ActionResult<List<Match>>> GetAll()
    {
        var callerTeamId = User.FindFirstValue("teamId");
        if (callerTeamId is null) return Ok(new List<Match>());

        var allMatches = await _matchservice.GetAllAsync();
        return allMatches.Where(m => m.TeamId == int.Parse(callerTeamId)).ToList();
    }

    [HttpGet("{id}")]
    public async Task<ActionResult<Match>> GetById(int id)
    {
        var match = await _matchservice.GetByIdAsync(id);
        if (match is null) return NotFound();

        var callerTeamId = User.FindFirstValue("teamId");
        if (callerTeamId is null || int.Parse(callerTeamId) != match.TeamId) return Forbid();

        return match;
    }

    [HttpPost]
    [Authorize(Roles = $"{Roles.Coach}, {Roles.AssistantCoach}")]
    public async Task<ActionResult<Match>> Create(Match match)
    {
        var callerTeamId = User.FindFirstValue("teamId");
        if (callerTeamId is null || int.Parse(callerTeamId) != match.TeamId) return Forbid();

        var statusError = ValidateStatus(match) ?? ValidateDate(match);
        if (statusError is not null) return BadRequest(new[] { statusError });

        match.GamePlan = null;
        match.OpponentNotes = null;

        var created = await _matchservice.CreateAsync(match);
        return CreatedAtAction(nameof(GetById), new { id = created.Id }, created);
    }

    [HttpPut("{id}")]
    [Authorize(Roles = $"{Roles.Coach}, {Roles.AssistantCoach}")]
    public async Task<IActionResult> Update(int id, Match match)
    {
        var existing = await _matchservice.GetByIdAsync(id);
        if (existing is null) return NotFound();

        var callerTeamId = User.FindFirstValue("teamId");
        if (callerTeamId is null || int.Parse(callerTeamId) != existing.TeamId) return Forbid();
        
        var statusError = ValidateStatus(match) ?? ValidateDate(match, existing);
        if (statusError is not null) return BadRequest(new[] { statusError });

        var success = await _matchservice.UpdateAsync(id, match);
        if (!success) return NotFound();
        return NoContent();
    }

    [HttpPut("{id}/game-plan")]
    [Authorize(Roles = $"{Roles.Coach}, {Roles.AssistantCoach}")]
    public Task<IActionResult> UpdateGamePlan(int id, MatchNoteRequest request)
        => UpdateNote(id, nameof(Match.GamePlan), request);

    [HttpPut("{id}/opponent-notes")]
    public Task<IActionResult> UpdateOpponentNotes(int id, MatchNoteRequest request)
        => UpdateNote(id, nameof(Match.OpponentNotes), request);

    [HttpDelete("{id}")]
    [Authorize(Roles = Roles.Coach)]
    public async Task<IActionResult> Delete(int id)
    {
        var existing = await _matchservice.GetByIdAsync(id);
        if (existing is null) return NotFound();

        var callerTeamId = User.FindFirstValue("teamId");
        if (callerTeamId is null || int.Parse(callerTeamId) != existing.TeamId) return Forbid();
        
        var success = await _matchservice.DeleteAsync(id);
        if (!success) return NotFound();
        return NoContent();
    }
}