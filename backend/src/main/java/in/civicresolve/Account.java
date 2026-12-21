package in.civicresolve;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import org.springframework.data.jpa.repository.JpaRepository;

enum Role { CITIZEN, OFFICER, SUPERVISOR, ADMIN }

@Entity
class Account {
    @Id public String username;
    @JsonIgnore public String passwordHash;
    @Enumerated(EnumType.STRING) public Role role;
    public String department;

    protected Account() {}

    Account(String username, String hash, Role role, String department) {
        this.username = username;
        this.passwordHash = hash;
        this.role = role;
        this.department = department;
    }

    boolean manages() {
        return role == Role.SUPERVISOR || role == Role.ADMIN;
    }

    boolean eligible(String team) {
        return role == Role.OFFICER && (department.isEmpty() || department.equals(team));
    }
}

interface Accounts extends JpaRepository<Account, String> {
    java.util.List<Account> findByRole(Role role);
}
