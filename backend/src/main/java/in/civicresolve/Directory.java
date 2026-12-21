package in.civicresolve;

import java.nio.charset.StandardCharsets;
import java.util.Locale;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import static org.springframework.http.HttpStatus.*;
import org.springframework.web.server.ResponseStatusException;

@Service
class Directory implements ApplicationRunner {
    private final Accounts accounts;
    private final Departments teams;
    private final PasswordEncoder encoder;
    @Value("${ADMIN_PASSWORD:}") private String initialPassword;

    Directory(Accounts accounts, Departments teams, PasswordEncoder encoder) {
        this.accounts = accounts;
        this.teams = teams;
        this.encoder = encoder;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (teams.count() == 0) teams.saveAll(Department.defaults());
        if (!accounts.existsById("admin")) {
            create("admin", initialPassword, Role.ADMIN, "");
        }
    }

    @Transactional
    public void create(String username, String password, Role role, String department) {
        if (username == null || !username.matches("[a-z][a-z0-9_]{2,29}") || username.equals("system"))
            throw new ResponseStatusException(BAD_REQUEST, "Use 3–30 lowercase letters, digits or underscores. Start with a letter.");
        if (password == null || password.isBlank() || password.length() < 12 ||
                password.getBytes(StandardCharsets.UTF_8).length > 72)
            throw new ResponseStatusException(BAD_REQUEST, "Use a password of at least 12 characters and up to 72 bytes.");
        if (accounts.existsById(username))
            throw new ResponseStatusException(CONFLICT, "Choose a different username.");
        String team = role == Role.OFFICER && department != null ? department : "";
        if (!team.isBlank() && !teams.existsById(team))
            throw new ResponseStatusException(BAD_REQUEST, "Unknown department.");
        accounts.save(new Account(username, encoder.encode(password), role, team));
    }

    @Transactional
    public void addDepartment(String name, String keywords) {
        if (name == null || !name.matches("[A-Za-z][A-Za-z ]{1,29}") || keywords == null ||
                keywords.isBlank() || keywords.length() > 180)
            throw new ResponseStatusException(BAD_REQUEST, "Enter a department name and keywords.");
        if (teams.existsById(name.strip()))
            throw new ResponseStatusException(CONFLICT, "Department already exists.");
        teams.save(new Department(name.strip(), keywords.toLowerCase(Locale.ROOT)));
    }
}
