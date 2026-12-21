package in.civicresolve;

import java.util.*;

final class Routing {
    static final List<Stage> ACTIVE = List.of(Stage.OPEN, Stage.IN_PROGRESS);
    static final List<String> ZONES = List.of("North", "Central", "South", "East", "West");

    static String detect(String text, List<Department> teams) {
        String lower = text.toLowerCase(Locale.ROOT);
        int best = 0;
        String result = "General";
        teams.sort(Comparator.comparing(d -> d.name));
        for (Department team : teams) {
            int score = 0;
            for (String word : team.keywords.split(",")) {
                if (!word.isBlank() && lower.contains(word.strip())) score++;
            }
            if (score > best) {
                best = score;
                result = team.name;
            }
        }
        return result;
    }

    static Priority priority(String text, boolean hazard) {
        String lower = text.toLowerCase(Locale.ROOT);
        if (hazard || lower.matches("(?s).*(live wire|exposed wire|sinkhole|sewage overflow).*"))
            return Priority.URGENT;
        if (lower.matches("(?s).*(leak|flood|blocked|danger|broken|outage).*"))
            return Priority.HIGH;
        return Priority.NORMAL;
    }
}
