package com.example.foodorder;

import com.example.foodorder.model.FoodOrder;
import com.example.foodorder.repository.FoodOrderRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.Bean;

@SpringBootApplication
public class FoodOrderApplication {

    public static void main(String[] args) {
        SpringApplication.run(FoodOrderApplication.class, args);
    }

    @Bean
    public CommandLineRunner demoData(FoodOrderRepository repository) {
        return args -> {
            if (repository.count() == 0) {
                repository.save(new FoodOrder("John Doe", "Biriyani", 2, "456 Saffron Street"));
                repository.save(new FoodOrder("vishal", "Noodles", 5, "second street"));
                repository.save(new FoodOrder("vishal", "Burger", 6, "villapuram"));
            }
        };
    }
}
