package com.example.foodorder.controller;

import com.example.foodorder.model.FoodOrder;
import com.example.foodorder.repository.FoodOrderRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Optional;

@RestController
@RequestMapping("/api/orders")
@CrossOrigin(origins = "*")
public class FoodOrderController {

    private final FoodOrderRepository repository;

    @Autowired
    public FoodOrderController(FoodOrderRepository repository) {
        this.repository = repository;
    }

    // Get all orders
    @GetMapping
    public ResponseEntity<List<FoodOrder>> getAllOrders() {
        return ResponseEntity.ok(repository.findAll());
    }

    // Get order by ID
    @GetMapping("/{id}")
    public ResponseEntity<FoodOrder> getOrderById(@PathVariable Long id) {
        Optional<FoodOrder> order = repository.findById(id);
        return order.map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.status(HttpStatus.NOT_FOUND).build());
    }

    // Create a new order
    @PostMapping
    public ResponseEntity<?> createOrder(@RequestBody FoodOrder order) {
        if (order.getName() == null || order.getName().trim().isEmpty() ||
                order.getFood() == null || order.getFood().trim().isEmpty() ||
                order.getQuantity() == null || order.getQuantity() <= 0 ||
                order.getAddress() == null || order.getAddress().trim().isEmpty()) {
            return ResponseEntity.badRequest().body("Validation failed. Please check your inputs.");
        }
        FoodOrder savedOrder = repository.save(order);
        return ResponseEntity.status(HttpStatus.CREATED).body(savedOrder);
    }

    // Update an order
    @PutMapping("/{id}")
    public ResponseEntity<?> updateOrder(@PathVariable Long id, @RequestBody FoodOrder updatedOrder) {
        return repository.findById(id).map(order -> {
            if (updatedOrder.getName() == null || updatedOrder.getName().trim().isEmpty() ||
                    updatedOrder.getFood() == null || updatedOrder.getFood().trim().isEmpty() ||
                    updatedOrder.getQuantity() == null || updatedOrder.getQuantity() <= 0 ||
                    updatedOrder.getAddress() == null || updatedOrder.getAddress().trim().isEmpty()) {
                return ResponseEntity.badRequest().body("Validation failed. Please check your inputs.");
            }
            order.setName(updatedOrder.getName());
            order.setFood(updatedOrder.getFood());
            order.setQuantity(updatedOrder.getQuantity());
            order.setAddress(updatedOrder.getAddress());
            repository.save(order);
            return ResponseEntity.ok(order);
        }).orElseGet(() -> ResponseEntity.status(HttpStatus.NOT_FOUND).build());
    }

    // Delete an order
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteOrder(@PathVariable Long id) {
        if (repository.existsById(id)) {
            repository.deleteById(id);
            return ResponseEntity.noContent().build();
        }
        return ResponseEntity.status(HttpStatus.NOT_FOUND).build();
    }
}
