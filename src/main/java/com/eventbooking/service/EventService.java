package com.eventbooking.service;

import com.eventbooking.dto.CreateEventRequest;
import com.eventbooking.dto.EventResponse;
import com.eventbooking.exception.BadRequestException;
import com.eventbooking.exception.NotFoundException;
import com.eventbooking.model.Event;
import com.eventbooking.repository.BookingRepository;
import com.eventbooking.repository.EventRepository;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class EventService {

    private final EventRepository eventRepository;
    private final BookingRepository bookingRepository;

    public EventService(EventRepository eventRepository, BookingRepository bookingRepository) {
        this.eventRepository = eventRepository;
        this.bookingRepository = bookingRepository;
    }

    public EventResponse createEvent(CreateEventRequest request) {
        Event event = new Event();
        event.setName(request.getName());
        event.setDescription(request.getDescription());
        event.setVenue(request.getVenue());
        event.setEventDateTime(request.getEventDateTime());
        event.setTotalSeats(request.getTotalSeats());
        event.setAvailableSeats(request.getTotalSeats());
        event.setTicketPrice(request.getTicketPrice());

        Event saved = eventRepository.save(event);
        return toResponse(saved);
    }

    public List<EventResponse> getAllEvents() {
        return eventRepository.findAll().stream()
                .map(this::toResponse)
                .toList();
    }

    public EventResponse getEventById(Long id) {
        Event event = eventRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Event not found: " + id));
        return toResponse(event);
    }

    public EventResponse updateEvent(Long id, CreateEventRequest request) {
        Event event = eventRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Event not found: " + id));

        int soldSeats = event.getTotalSeats() - event.getAvailableSeats();
        if (request.getTotalSeats() < soldSeats) {
            throw new BadRequestException("Total seats cannot be less than already sold seats: " + soldSeats);
        }

        event.setName(request.getName());
        event.setDescription(request.getDescription());
        event.setVenue(request.getVenue());
        event.setEventDateTime(request.getEventDateTime());
        event.setTotalSeats(request.getTotalSeats());
        event.setAvailableSeats(request.getTotalSeats() - soldSeats);
        event.setTicketPrice(request.getTicketPrice());

        Event saved = eventRepository.save(event);
        return toResponse(saved);
    }

    public void deleteEvent(Long id) {
        Event event = eventRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Event not found: " + id));

        if (bookingRepository.countByEventId(id) > 0) {
            throw new BadRequestException("Cannot delete event with existing bookings");
        }

        eventRepository.delete(event);
    }

    EventResponse toResponse(Event event) {
        EventResponse response = new EventResponse();
        response.setId(event.getId());
        response.setName(event.getName());
        response.setDescription(event.getDescription());
        response.setVenue(event.getVenue());
        response.setEventDateTime(event.getEventDateTime());
        response.setTotalSeats(event.getTotalSeats());
        response.setAvailableSeats(event.getAvailableSeats());
        response.setSoldSeats(event.getTotalSeats() - event.getAvailableSeats());
        response.setTicketPrice(event.getTicketPrice());
        return response;
    }
}
