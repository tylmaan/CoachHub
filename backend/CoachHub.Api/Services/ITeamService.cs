using CoachHub.Api.Models;

namespace CoachHub.Api.Services;

public enum DeleteTeamResult
{
    Deleted,
    NotFound,
    HasStaff
}

public interface ITeamService
{
    Task<List<Team>> GetAllAsync();
    Task<Team?> GetByIdAsync(int id);
    Task<Team> CreateAsync(Team team);
    Task<bool> UpdateAsync(int id, Team team);
    Task<DeleteTeamResult> DeleteAsync(int id);
}