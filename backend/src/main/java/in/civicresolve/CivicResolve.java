package in.civicresolve;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class CivicResolve {
    public static void main(String[] args) {
        SpringApplication.run(CivicResolve.class, args);
    }
}
