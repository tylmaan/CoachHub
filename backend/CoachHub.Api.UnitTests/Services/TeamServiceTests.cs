using CoachHub.Api.Models;
using CoachHub.Api.Services;
using Microsoft.EntityFrameworkCore;

namespace CoachHub.Api.UnitTests.Services;

public class TeamServiceTests : IDisposable
{
    private readonly TestDb _db = new();
    private readonly IFileStorageService _files = Substitute.For<IFileStorageService>();
    private readonly TeamService _sut;

    public TeamServiceTests()
    {
        _sut = new TeamService(_db.Context, _files);
    }

    public void Dispose() => _db.Dispose();

    [Fact]
    public async Task CreateAsync_PersistsTeamWithDefaultKits()
    {
        var created = await _sut.CreateAsync(new Team { Name = "Lions" });

        created.Id.Should().BeGreaterThan(0);
        var saved = await _db.NewContext().Teams.SingleAsync();
        saved.Name.Should().Be("Lions");
        saved.HomeKit.PrimaryColor.Should().Be("#7c3aed");
        saved.AwayKit.SecondaryColor.Should().Be("#7c3aed");
        saved.GoalkeeperKit.PrimaryColor.Should().Be("#16a34a");
    }

    [Fact]
    public async Task GetAllAsync_ReturnsAllTeams()
    {
        await _db.Context.AddTeamAsync("A");
        await _db.Context.AddTeamAsync("B");

        (await _sut.GetAllAsync()).Select(t => t.Name).Should().BeEquivalentTo("A", "B");
    }

    [Fact]
    public async Task GetByIdAsync_ReturnsTeamOrNull()
    {
        var team = await _db.Context.AddTeamAsync("A");

        (await _sut.GetByIdAsync(team.Id))!.Name.Should().Be("A");
        (await _sut.GetByIdAsync(404)).Should().BeNull();
    }

    [Fact]
    public async Task UpdateAsync_CopiesFieldsIncludingKits()
    {
        var team = await _db.Context.AddTeamAsync("Old");

        var update = new Team
        {
            Name = "New",
            CountryCode = "PL",
            League = "Ekstraklasa",
            LogoUrl = "/uploads/logo.png",
            HomeKit = new Kit { Pattern = "Stripes", PrimaryColor = "#111111", SecondaryColor = "#222222" },
            AwayKit = new Kit { Pattern = "Solid", PrimaryColor = "#333333", SecondaryColor = "#444444" },
            GoalkeeperKit = new Kit { Pattern = "Hoops", PrimaryColor = "#555555", SecondaryColor = "#666666" }
        };

        var ok = await _sut.UpdateAsync(team.Id, update);

        ok.Should().BeTrue();
        var saved = await _db.NewContext().Teams.SingleAsync();
        saved.Name.Should().Be("New");
        saved.CountryCode.Should().Be("PL");
        saved.League.Should().Be("Ekstraklasa");
        saved.LogoUrl.Should().Be("/uploads/logo.png");
        saved.HomeKit.Pattern.Should().Be("Stripes");
        saved.HomeKit.PrimaryColor.Should().Be("#111111");
        saved.AwayKit.SecondaryColor.Should().Be("#444444");
        saved.GoalkeeperKit.Pattern.Should().Be("Hoops");
    }

    [Fact]
    public async Task UpdateAsync_ReturnsFalse_WhenMissing()
    {
        (await _sut.UpdateAsync(404, new Team { Name = "X" })).Should().BeFalse();
    }

    [Fact]
    public async Task UpdateAsync_DeletesOldLogo_OnlyWhenLogoChanged()
    {
        var team = await _db.Context.AddTeamAsync("T", logoUrl: "/uploads/old.png");

        await _sut.UpdateAsync(team.Id, new Team { Name = "T", LogoUrl = "/uploads/old.png" });
        _files.DidNotReceiveWithAnyArgs().DeleteFile(default);

        await _sut.UpdateAsync(team.Id, new Team { Name = "T", LogoUrl = "/uploads/new.png" });
        _files.Received(1).DeleteFile("/uploads/old.png");
    }

    [Fact]
    public async Task DeleteAsync_RemovesTeamAndDeletesLogo()
    {
        var team = await _db.Context.AddTeamAsync("T", logoUrl: "/uploads/logo.png");

        var result = await _sut.DeleteAsync(team.Id);

        result.Should().Be(DeleteTeamResult.Deleted);
        (await _db.NewContext().Teams.CountAsync()).Should().Be(0);
        _files.Received(1).DeleteFile("/uploads/logo.png");
    }

    [Fact]
    public async Task DeleteAsync_ReturnsNotFound_WhenMissing()
    {
        (await _sut.DeleteAsync(404)).Should().Be(DeleteTeamResult.NotFound);
        _files.DidNotReceiveWithAnyArgs().DeleteFile(default);
    }

    [Fact]
    public async Task DeleteAsync_ReturnsHasStaff_AndKeepsEverything_WhenTheTeamHasStaff()
    {
        var team = await _db.Context.AddTeamAsync("T", logoUrl: "/uploads/logo.png");
        await _db.Context.AddPlayerAsync(team.Id);
        await _db.Context.AddUserAsync("coach-1", teamId: team.Id);

        var result = await _sut.DeleteAsync(team.Id);

        result.Should().Be(DeleteTeamResult.HasStaff);
        var check = _db.NewContext();
        (await check.Teams.CountAsync()).Should().Be(1);
        (await check.Players.CountAsync()).Should().Be(1);
        _files.DidNotReceiveWithAnyArgs().DeleteFile(default);
    }

    [Fact]
    public async Task DeleteAsync_IgnoresStaffOfOtherTeams()
    {
        var team = await _db.Context.AddTeamAsync("T");
        var other = await _db.Context.AddTeamAsync("Other");
        await _db.Context.AddUserAsync("coach-1", teamId: other.Id);
        await _db.Context.AddUserAsync("admin-1");

        (await _sut.DeleteAsync(team.Id)).Should().Be(DeleteTeamResult.Deleted);
    }

    [Fact]
    public async Task DeleteAsync_RemovesAppearancesAndEventsOfItsPlayers()
    {
        var team = await _db.Context.AddTeamAsync();
        var player = await _db.Context.AddPlayerAsync(team.Id);
        var match = await _db.Context.AddMatchAsync(team.Id);
        await _db.Context.AddAppearanceAsync(match.Id, player.Id);
        await _db.Context.AddEventAsync(match.Id, "Goal", player.Id, 10);
        await _db.Context.AddEventAsync(match.Id, "Goal", null, 70, team: "Them");
        _db.Context.ChangeTracker.Clear();

        var result = await _sut.DeleteAsync(team.Id);

        result.Should().Be(DeleteTeamResult.Deleted);
        var check = _db.NewContext();
        (await check.MatchAppearances.CountAsync()).Should().Be(0);
        (await check.MatchEvents.CountAsync()).Should().Be(0);
        (await check.Players.CountAsync()).Should().Be(0);
        (await check.Matches.CountAsync()).Should().Be(0);
    }

    [Fact]
    public async Task DeleteAsync_DoesNotTouchTheDataOfOtherTeams()
    {
        var team = await _db.Context.AddTeamAsync("T");
        var other = await _db.Context.AddTeamAsync("Other");
        var player = await _db.Context.AddPlayerAsync(team.Id);
        var otherPlayer = await _db.Context.AddPlayerAsync(other.Id);
        var match = await _db.Context.AddMatchAsync(team.Id);
        var otherMatch = await _db.Context.AddMatchAsync(other.Id);
        await _db.Context.AddAppearanceAsync(match.Id, player.Id);
        await _db.Context.AddAppearanceAsync(otherMatch.Id, otherPlayer.Id);
        await _db.Context.AddEventAsync(otherMatch.Id, "Goal", otherPlayer.Id, 5);
        _db.Context.ChangeTracker.Clear();

        await _sut.DeleteAsync(team.Id);

        var check = _db.NewContext();
        (await check.Teams.SingleAsync()).Id.Should().Be(other.Id);
        (await check.MatchAppearances.SingleAsync()).PlayerId.Should().Be(otherPlayer.Id);
        (await check.MatchEvents.SingleAsync()).PlayerId.Should().Be(otherPlayer.Id);
    }

    [Fact]
    public async Task DeleteAsync_DeletesTheFilesOfTheTeamItsPlayersAndItsMatches()
    {
        var team = await _db.Context.AddTeamAsync("T", logoUrl: "/uploads/team.png");
        await _db.Context.AddPlayerAsync(team.Id, photoUrl: "/uploads/player.png");
        await _db.Context.AddPlayerAsync(team.Id, lastName: "NoPhoto");
        await _db.Context.AddMatchAsync(team.Id, opponentLogoUrl: "/uploads/opponent.png");

        await _sut.DeleteAsync(team.Id);

        _files.Received(1).DeleteFile("/uploads/team.png");
        _files.Received(1).DeleteFile("/uploads/player.png");
        _files.Received(1).DeleteFile("/uploads/opponent.png");
    }

    [Fact]
    public async Task DeleteAsync_KeepsTheFilesOfOtherTeams()
    {
        var team = await _db.Context.AddTeamAsync("T");
        var other = await _db.Context.AddTeamAsync("Other", logoUrl: "/uploads/other.png");
        await _db.Context.AddPlayerAsync(other.Id, photoUrl: "/uploads/other-player.png");

        await _sut.DeleteAsync(team.Id);

        _files.DidNotReceive().DeleteFile("/uploads/other.png");
        _files.DidNotReceive().DeleteFile("/uploads/other-player.png");
    }

    [Fact]
    public async Task DeleteAsync_CascadesToPlayersAndMatches()
    {
        var team = await _db.Context.AddTeamAsync();
        await _db.Context.AddPlayerAsync(team.Id);
        await _db.Context.AddMatchAsync(team.Id);

        await _sut.DeleteAsync(team.Id);

        var check = _db.NewContext();
        (await check.Players.CountAsync()).Should().Be(0);
        (await check.Matches.CountAsync()).Should().Be(0);
    }
}
