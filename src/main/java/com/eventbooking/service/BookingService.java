package com.eventbooking.service;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.eventbooking.dto.BookingResponse;
import com.eventbooking.dto.CreateBookingRequest;
import com.eventbooking.exception.BadRequestException;
import com.eventbooking.exception.NotFoundException;
import com.eventbooking.model.Booking;
import com.eventbooking.model.BookingStatus;
import com.eventbooking.model.Event;
import com.eventbooking.repository.BookingRepository;
import com.eventbooking.repository.EventRepository;

@Service
public class BookingService {

    private final BookingRepository bookingRepository;
    private final EventRepository eventRepository;

    public BookingService(BookingRepository bookingRepository, EventRepository eventRepository) {
        this.bookingRepository = bookingRepository;
        this.eventRepository = eventRepository;
    }

    @Transactional
    public BookingResponse createBooking(CreateBookingRequest request) {
        Event event = eventRepository.findByIdForUpdate(request.getEventId())
                .orElseThrow(() -> new NotFoundException("Event not found: " + request.getEventId()));

        int remaining = event.getAvailableSeats() - request.getQuantity();
        if (remaining < 0) {
            throw new BadRequestException("Not enough seats available");
        }

        event.setAvailableSeats(remaining);

        Booking booking = new Booking();
        booking.setEvent(event);
        booking.setCustomerName(request.getCustomerName());
        booking.setCustomerEmail(request.getCustomerEmail());
        booking.setQuantity(request.getQuantity());
        booking.setPaymentMethod(request.getPaymentMethod());
        booking.setSelectedSeats(request.getSelectedSeats());
        booking.setBookedAt(LocalDateTime.now());
        booking.setStatus(BookingStatus.CONFIRMED);

        Booking saved = bookingRepository.save(booking);
        return toResponse(saved);
    }

    public List<BookingResponse> getAllBookings() {
        return bookingRepository.findAll().stream()
                .map(this::toResponse)
                .toList();
    }

    private BookingResponse toResponse(Booking booking) {
        BookingResponse response = new BookingResponse();
        response.setId(booking.getId());
        response.setEventId(booking.getEvent().getId());
        response.setCustomerName(booking.getCustomerName());
        response.setCustomerEmail(booking.getCustomerEmail());
        response.setQuantity(booking.getQuantity());
        response.setPaymentMethod(booking.getPaymentMethod());
        response.setSelectedSeats(booking.getSelectedSeats());
        response.setStatus(booking.getStatus());
        response.setBookedAt(booking.getBookedAt());
        return response;
    }
}
