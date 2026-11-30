/**
 * Central XP configuration for BestMe.
 * You can adjust any XP values here in one place.
 */
export const XP_CONFIG = {
  // Default rewards across new games (Chapter "Φίλοι" and future chapters)
  STEP_COMPLETED: 10, // +10 per completed step / story / scenario / retry
  GAME_FINISHED: 40, // +40 when finishing a whole game / summary
  BIG_MILESTONE: 50, // +50 at the final closing milestone + Library card

  // Per-game summary totals shown in the Games Hub
  GAMES: {
    my_criteria: {
      estimatedMinutes: 8,
      displayTotalXp: 150,
    },
    mirror_or_warning: {
      estimatedMinutes: 7,
      storyStepXp: 10,
      summaryXp: 40,
      milestoneXp: 50,
      displayTotalXp: 150, // 6*10 + 40 + 50
    },
    say_no_keep_friendship: {
      estimatedMinutes: 7,
      scenarioStepXp: 10,
      retryStepXp: 10,
      summaryXp: 40,
      milestoneXp: 50,
      displayTotalXp: 120, // 3*10 + 40 + 50
    },
    whos_on_my_team: {
      estimatedMinutes: 6,
      pickTeamXp: 10,
      reflectionSummaryXp: 40,
      milestoneXp: 50,
      displayTotalXp: 100, // 10 + 40 + 50
    },
    // Chapter: Προτεραιότητες
    jar_of_rocks: {
      estimatedMinutes: 6,
      roundStepXp: 10,
      fitJarXp: 40,
      milestoneXp: 50,
      displayTotalXp: 110, // 2*10 + 40 + 50
    },
    eisenhower_matrix: {
      estimatedMinutes: 8,
      halfwayStepXp: 10,
      sortedAllXp: 40,
      milestoneXp: 50,
      displayTotalXp: 100, // 10 + 40 + 50
    },
    pareto_80_20: {
      estimatedMinutes: 6,
      pickThreeXp: 10,
      revealImpactXp: 40,
      milestoneXp: 50,
      displayTotalXp: 100, // 10 + 40 + 50
    },
    hours_168: {
      estimatedMinutes: 7,
      fitWeekXp: 10,
      moveExperimentXp: 40,
      milestoneXp: 50,
      displayTotalXp: 100, // 10 + 40 + 50
    },
    two_good_things: {
      estimatedMinutes: 7,
      dilemmaStepXp: 10,
      allDilemmasXp: 40,
      milestoneXp: 50,
      displayTotalXp: 150, // 6*10 + 40 + 50
    },
    // Chapter: Φόβος αποτυχίας και γονείς
    success_cycle: {
      estimatedMinutes: 7,
      storyStepXp: 10,
      personalCycleXp: 10,
      summaryXp: 40,
      milestoneXp: 50,
      displayTotalXp: 120, // 3*10 + 40 + 50
    },
    inner_critic: {
      estimatedMinutes: 6,
      roundStepXp: 10,
      retryStepXp: 10,
      summaryXp: 40,
      milestoneXp: 50,
      displayTotalXp: 140, // 5*10 + 40 + 50
    },
    failure_lab: {
      estimatedMinutes: 6,
      debriefStepXp: 10,
      maxDailyDebriefs: 5,
      saveLessonXp: 40,
      milestoneXp: 50,
      displayTotalXp: 120, // 3*10 + 40 + 50
    },
    how_to_tell_bad_news: {
      estimatedMinutes: 8,
      scenarioStepXp: 10,
      retryStepXp: 10,
      summaryXp: 40,
      milestoneXp: 50,
      displayTotalXp: 120, // 3*10 + 40 + 50
    },
    // Chapter: Οι μπάρες μου
    relationship_accounts: {
      estimatedMinutes: 5,
      loggedActionXp: 5,
      firstUseXp: 40,
      milestoneXp: 50,
      displayTotalXp: 95, // 40 + 5 + 50
    },
    energy_bars: {
      estimatedMinutes: 5,
      loggedActionXp: 5,
      firstUseXp: 40,
      milestoneXp: 50,
      displayTotalXp: 95, // 40 + 5 + 50
    },
    bars_dashboard: {
      estimatedMinutes: 3,
      firstUseXp: 40,
      milestoneXp: 50,
      displayTotalXp: 90, // 40 + 50
    },
    what_if_simulator: {
      estimatedMinutes: 4,
      loggedActionXp: 5,
      firstUseXp: 40,
      milestoneXp: 50,
      displayTotalXp: 95, // 40 + 5 + 50
    },
    // Chapter: Ηρεμία και αυτογνωσία
    three_circles: {
      estimatedMinutes: 7,
      stepXp: 10,
      finishedXp: 40,
      milestoneXp: 50,
      displayTotalXp: 110, // 2*10 + 40 + 50
    },
    state_breaker: {
      estimatedMinutes: 3,
      runXp: 10,
      maxDailyRuns: 5,
      threeRunsXp: 40,
      tenRunsMilestoneXp: 50,
      displayTotalXp: 120, // 3*10 + 40 + 50
    },
    what_do_i_need: {
      estimatedMinutes: 8,
      stepXp: 10,
      finishedQuizXp: 40,
      milestoneXp: 50,
      displayTotalXp: 100, // 10 + 40 + 50
    },
  },
  BARS: {
    LOGGED_ACTION: 5,
    FIRST_USE: 40,
    BIG_MILESTONE: 50,
  },
} as const;

