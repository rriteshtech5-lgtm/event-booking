package com.eventbooking.config;

import com.eventbooking.model.Event;
import com.eventbooking.repository.EventRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Configuration
public class DataInitializer {

    @Bean
    CommandLineRunner seedData(EventRepository eventRepository) {
        return args -> {
            if (eventRepository.count() > 0) {
                return;
            }

            Event e1 = new Event();
            e1.setName("Tech Conference 2026");
            e1.setDescription("Annual technology conference");
            e1.setVenue("Hall A");
            e1.setEventDateTime(LocalDateTime.now().plusDays(30));
            e1.setTotalSeats(1000);
            e1.setAvailableSeats(1000);
            e1.setTicketPrice(new BigDecimal("1499.00"));

            Event e2 = new Event();
            e2.setName("Music Fest");
            e2.setDescription("Live bands and performances");
            e2.setVenue("Open Ground");
            e2.setEventDateTime(LocalDateTime.now().plusDays(45));
            e2.setTotalSeats(5000);
            e2.setAvailableSeats(5000);
            e2.setTicketPrice(new BigDecimal("799.00"));

            eventRepository.save(e1);
            eventRepository.save(e2);
        };
    }
}
