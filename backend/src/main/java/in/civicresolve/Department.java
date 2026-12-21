package in.civicresolve;

import jakarta.persistence.*;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

@Entity
class Department {
    @Id public String name;
    public String keywords;

    protected Department() {}

    Department(String name, String keywords) {
        this.name = name;
        this.keywords = keywords;
    }

    static List<Department> defaults() {
        return List.of(
            new Department("Roads", "pothole,road,footpath,pavement,sidewalk"),
            new Department("Water", "water,pipe,leak,drain,sewer,flood"),
            new Department("Lighting", "streetlight,street light,lamp,wire,electric"),
            new Department("Sanitation", "rubbish,garbage,waste,bin,trash,litter"),
            new Department("Parks", "tree,park,playground,bench"),
            new Department("General", "")
        );
    }
}

interface Departments extends JpaRepository<Department, String> {}
