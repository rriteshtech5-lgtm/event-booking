import { useEffect, useMemo, useRef, useState } from "react";
import eventifyLogo from "./assets/eventify-logo.svg";
import eventifyLoginLogo from "./assets/eventify-login-logo.svg";

const emptyEvent = {
  name: "",
  description: "",
  venue: "",
  eventDateTime: "",
  totalSeats: "",
  ticketPrice: ""
};

const emptyBooking = {
  eventId: "",
  customerName: "",
  customerEmail: "",
  quantity: 1,
  selectedSeats: "",
  paymentMethod: "card",
  cardName: "",
  cardNumber: "",
  cardExpiry: "",
  cardCvv: "",
  upiId: "",
  bankName: "",
  accountNumber: "",
  ifsc: ""
};

const loginDefaults = {
  manager: {
    username: "manager",
    password: "manager123"
  },
  guest: {
    username: "guest",
    password: "guest123"
  }
};

const guestGalleryImages = [
  {
    src: "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=1200&q=80",
    alt: "Live music concert crowd",
    label: "Concert Nights"
  },
  {
    src: "https://images.unsplash.com/photo-1475721027785-f74eccf877e2?auto=format&fit=crop&w=1200&q=80",
    alt: "Conference hall with keynote speaker",
    label: "Tech Conferences"
  },
  {
    src: "https://images.unsplash.com/photo-1519671482749-fd09be7ccebf?auto=format&fit=crop&w=1200&q=80",
    alt: "Festival lights and celebration atmosphere",
    label: "Festival Experiences"
  }
];

const guestSectionAnchors = ["home", "about", "events", "book-tickets", "contact", "about-us-footer"];

const socialMediaLinks = [
  {
    name: "Facebook",
    href: "https://facebook.com",
    icon: "https://cdn.simpleicons.org/facebook/ffffff"
  },
  {
    name: "Instagram",
    href: "https://instagram.com",
    icon: "https://cdn.simpleicons.org/instagram/ffffff"
  },
  {
    name: "Twitter (X)",
    href: "https://x.com",
    icon: "https://cdn.simpleicons.org/x/ffffff"
  },
  {
    name: "LinkedIn",
    href: "https://linkedin.com",
    icon: "https://cdn.simpleicons.org/linkedin/ffffff"
  }
];

function App() {
  const [events, setEvents] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [isLoggedIn, setIsLoggedIn] = useState(() => localStorage.getItem("event-booking-auth") === "true");
  const [userRole, setUserRole] = useState(() => localStorage.getItem("event-booking-role") || "manager");
  const [loginForm, setLoginForm] = useState({ username: "", password: "", guestName: "", guestEmail: "" });
  const [guestProfile, setGuestProfile] = useState(() => ({
    name: localStorage.getItem("event-booking-guest-name") || "",
    email: localStorage.getItem("event-booking-guest-email") || ""
  }));
  const [eventForm, setEventForm] = useState(emptyEvent);
  const [bookingForm, setBookingForm] = useState(emptyBooking);
  const [activeCardBookingId, setActiveCardBookingId] = useState(null);
  const [cardBookingForm, setCardBookingForm] = useState(emptyBooking);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState({ type: "", message: "" });
  const [payingCardId, setPayingCardId] = useState(null);
  const [eventAmountPreview, setEventAmountPreview] = useState(null);
  const [bookingPopup, setBookingPopup] = useState({
    open: false,
    title: "",
    message: "",
    selectedSeats: ""
  });
  const [editingEventId, setEditingEventId] = useState(null);
  const [eventEditForm, setEventEditForm] = useState(emptyEvent);
  const [eventQuery, setEventQuery] = useState("");
  const [availabilityFilter, setAvailabilityFilter] = useState("all");
  const [eventSort, setEventSort] = useState("soonest");
  const [guestFavoriteEvents, setGuestFavoriteEvents] = useState(() => {
    try {
      const raw = localStorage.getItem("event-booking-guest-favorites");
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [guestEventFilter, setGuestEventFilter] = useState("all");
  const [guestEventSort, setGuestEventSort] = useState("soonest");
  const [guestBudgetCap, setGuestBudgetCap] = useState("");
  const [newsletterEmail, setNewsletterEmail] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeAnchor, setActiveAnchor] = useState("home");
  const knownEventIdsRef = useRef(new Set());
  const hasLoadedOnceRef = useRef(false);
  const menuRef = useRef(null);

  function isEventLive(eventDateTime) {
    const start = new Date(eventDateTime);
    if (Number.isNaN(start.getTime())) {
      return false;
    }

    const now = new Date();
    const liveWindowStart = start.getTime() - 3 * 60 * 60 * 1000;
    const liveWindowEnd = start.getTime() + 15 * 60 * 1000;

    return now.getTime() >= liveWindowStart && now.getTime() <= liveWindowEnd;
  }

  function toDateTimeLocalValue(value) {
    if (!value) {
      return "";
    }

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
      return "";
    }

    const timezoneAdjusted = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
    return timezoneAdjusted.toISOString().slice(0, 16);
  }

  const upcomingCount = useMemo(
    () => events.filter((item) => new Date(item.eventDateTime) > new Date()).length,
    [events]
  );

  const totalTicketsBooked = useMemo(
    () => bookings.reduce((sum, booking) => sum + (Number(booking.quantity) || 0), 0),
    [bookings]
  );

  const latestBookings = useMemo(() => bookings.slice(0, 4), [bookings]);

  const guestBookings = useMemo(() => {
    if (!guestProfile.email) {
      return [];
    }

    return bookings.filter(
      (booking) => String(booking.customerEmail || "").toLowerCase() === String(guestProfile.email).toLowerCase()
    );
  }, [bookings, guestProfile.email]);

  const visibleBookings = useMemo(
    () => (userRole === "guest" ? guestBookings.slice(0, 4) : latestBookings),
    [userRole, guestBookings, latestBookings]
  );

  const featuredEvent = useMemo(
    () => events.find((event) => new Date(event.eventDateTime) > new Date()) || events[0],
    [events]
  );

  const liveNowCount = useMemo(
    () => events.filter((event) => isEventLive(event.eventDateTime)).length,
    [events]
  );

  const highDemandCount = useMemo(
    () => events.filter((event) => (Number(event.soldSeats || 0) / Math.max(1, Number(event.totalSeats || 0))) >= 0.7).length,
    [events]
  );

  const todayEventsCount = useMemo(() => {
    const today = new Date().toDateString();
    return events.filter((event) => new Date(event.eventDateTime).toDateString() === today).length;
  }, [events]);

  const filteredEvents = useMemo(() => {
    const query = eventQuery.trim().toLowerCase();

    let next = events.filter((event) => {
      const matchesQuery =
        query.length === 0 ||
        event.name.toLowerCase().includes(query) ||
        event.venue.toLowerCase().includes(query) ||
        event.description.toLowerCase().includes(query);

      const seats = Number(event.availableSeats || 0);
      const matchesAvailability =
        availabilityFilter === "all" ||
        (availabilityFilter === "available" && seats > 0) ||
        (availabilityFilter === "limited" && seats > 0 && seats <= 20) ||
        (availabilityFilter === "soldout" && seats <= 0);

      return matchesQuery && matchesAvailability;
    });

    next.sort((a, b) => {
      if (eventSort === "priceLow") {
        return Number(a.ticketPrice || 0) - Number(b.ticketPrice || 0);
      }

      if (eventSort === "priceHigh") {
        return Number(b.ticketPrice || 0) - Number(a.ticketPrice || 0);
      }

      if (eventSort === "popular") {
        return Number(b.soldSeats || 0) - Number(a.soldSeats || 0);
      }

      return new Date(a.eventDateTime).getTime() - new Date(b.eventDateTime).getTime();
    });

    return next;
  }, [events, eventQuery, availabilityFilter, eventSort]);

  const guestSpendTotal = useMemo(
    () => guestBookings.reduce((sum, booking) => sum + Number(booking.totalAmount || 0), 0),
    [guestBookings]
  );

  const guestVisibleEvents = useMemo(() => {
    const budgetCap = Number(guestBudgetCap || 0);
    const hasBudgetCap = Number.isFinite(budgetCap) && budgetCap > 0;

    let next = events.filter((event) => {
      const eventDate = new Date(event.eventDateTime);
      const availableSeats = Number(event.availableSeats || 0);
      const ticketPrice = Number(event.ticketPrice || 0);
      const isSaved = guestFavoriteEvents.includes(event.id);

      const passFilter =
        guestEventFilter === "all" ||
        (guestEventFilter === "live" && isEventLive(event.eventDateTime)) ||
        (guestEventFilter === "today" && eventDate.toDateString() === new Date().toDateString()) ||
        (guestEventFilter === "available" && availableSeats > 0) ||
        (guestEventFilter === "saved" && isSaved);

      const passBudget = !hasBudgetCap || ticketPrice <= budgetCap;

      return passFilter && passBudget;
    });

    next.sort((a, b) => {
      if (guestEventSort === "priceLow") {
        return Number(a.ticketPrice || 0) - Number(b.ticketPrice || 0);
      }

      if (guestEventSort === "priceHigh") {
        return Number(b.ticketPrice || 0) - Number(a.ticketPrice || 0);
      }

      if (guestEventSort === "popular") {
        return Number(b.soldSeats || 0) - Number(a.soldSeats || 0);
      }

      return new Date(a.eventDateTime).getTime() - new Date(b.eventDateTime).getTime();
    });

    return next;
  }, [events, guestEventFilter, guestEventSort, guestBudgetCap, guestFavoriteEvents]);

  const guestRecommendations = useMemo(() => {
    const savedEventMap = new Map(events.map((event) => [event.id, event]));
    const savedEvents = guestFavoriteEvents
      .map((eventId) => savedEventMap.get(eventId))
      .filter(Boolean);

    const preferredVenues = new Set(savedEvents.map((event) => String(event.venue).toLowerCase()));

    return events
      .filter((event) => Number(event.availableSeats || 0) > 0)
      .filter((event) => !guestFavoriteEvents.includes(event.id))
      .sort((a, b) => {
        const aVenueMatch = preferredVenues.has(String(a.venue).toLowerCase()) ? 1 : 0;
        const bVenueMatch = preferredVenues.has(String(b.venue).toLowerCase()) ? 1 : 0;

        if (bVenueMatch !== aVenueMatch) {
          return bVenueMatch - aVenueMatch;
        }

        return Number(a.ticketPrice || 0) - Number(b.ticketPrice || 0);
      })
      .slice(0, 3);
  }, [events, guestFavoriteEvents]);

  const selectedBookingEvent = useMemo(
    () => events.find((event) => String(event.id) === String(bookingForm.eventId)),
    [events, bookingForm.eventId]
  );

  const selectedBookingTotal = useMemo(() => {
    if (!selectedBookingEvent) {
      return 0;
    }

    return Number(selectedBookingEvent.ticketPrice || 0) * Number(bookingForm.quantity || 0);
  }, [selectedBookingEvent, bookingForm.quantity]);

  async function fetchData() {
    try {
      setLoading(true);
      const [eventsRes, bookingsRes] = await Promise.all([
        fetch("/api/events"),
        fetch("/api/bookings")
      ]);

      if (!eventsRes.ok || !bookingsRes.ok) {
        throw new Error("Unable to load data");
      }

      const eventsJson = await eventsRes.json();
      const bookingsJson = await bookingsRes.json();

      const previousIds = knownEventIdsRef.current;
      const currentIds = new Set(eventsJson.map((event) => event.id));
      const newEvents = eventsJson.filter((event) => hasLoadedOnceRef.current && !previousIds.has(event.id));

      setEvents(eventsJson);
      setBookings(bookingsJson);

      if (newEvents.length > 0) {
        setStatus({
          type: "success",
          message: `New event alert: ${newEvents.map((event) => event.name).join(", ")}`
        });
      } else if (!hasLoadedOnceRef.current) {
        setStatus({ type: "success", message: "Live data synced." });
      }

      knownEventIdsRef.current = currentIds;
      hasLoadedOnceRef.current = true;
    } catch (error) {
      setStatus({ type: "error", message: error.message });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchData();
    const intervalId = window.setInterval(fetchData, 30000);

    return () => window.clearInterval(intervalId);
  }, []);

  useEffect(() => {
    if (userRole !== "guest") {
      return;
    }

    setBookingForm((prev) => ({
      ...prev,
      customerName: guestProfile.name || prev.customerName,
      customerEmail: guestProfile.email || prev.customerEmail
    }));
  }, [userRole, guestProfile.name, guestProfile.email]);

  useEffect(() => {
    localStorage.setItem("event-booking-guest-favorites", JSON.stringify(guestFavoriteEvents));
  }, [guestFavoriteEvents]);

  useEffect(() => {
    if (!isLoggedIn || userRole !== "guest") {
      return;
    }

    const observers = [];

    guestSectionAnchors.forEach((sectionId) => {
      const target = document.getElementById(sectionId);
      if (!target) {
        return;
      }

      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              setActiveAnchor(sectionId);
            }
          });
        },
        { threshold: 0.35 }
      );

      observer.observe(target);
      observers.push(observer);
    });

    return () => {
      observers.forEach((observer) => observer.disconnect());
    };
  }, [isLoggedIn, userRole]);

  useEffect(() => {
    if (!menuOpen) {
      return;
    }

    function onDocumentClick(event) {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setMenuOpen(false);
      }
    }

    document.addEventListener("mousedown", onDocumentClick);
    return () => document.removeEventListener("mousedown", onDocumentClick);
  }, [menuOpen]);

  function onEventChange(e) {
    const { name, value } = e.target;
    setEventForm((prev) => ({ ...prev, [name]: value }));

    if (name === "totalSeats" || name === "ticketPrice") {
      setEventAmountPreview(null);
    }
  }

  function previewEventAmount() {
    const seats = Number(eventForm.totalSeats);
    const price = Number(eventForm.ticketPrice);

    if (!Number.isFinite(seats) || seats <= 0 || !Number.isFinite(price) || price <= 0) {
      setStatus({ type: "error", message: "Enter valid total seats and ticket price first." });
      setEventAmountPreview(null);
      return;
    }

    setStatus({ type: "", message: "" });
    setEventAmountPreview(seats * price);
  }

  function onBookingChange(e) {
    const { name, value } = e.target;
    setBookingForm((prev) => ({ ...prev, [name]: value }));
  }

  function onCardBookingChange(e) {
    const { name, value } = e.target;
    setCardBookingForm((prev) => ({ ...prev, [name]: value }));
  }

  function onLoginChange(e) {
    const { name, value } = e.target;
    setLoginForm((prev) => ({ ...prev, [name]: value }));
  }

  function onPaymentMethodChange(e) {
    const { value } = e.target;
    setBookingForm((prev) => ({ ...prev, paymentMethod: value }));
    setCardBookingForm((prev) => ({ ...prev, paymentMethod: value }));
  }

  function openCardBooking(event) {
    setActiveCardBookingId(event.id);
    setCardBookingForm({
      eventId: String(event.id),
      customerName: bookingForm.customerName || guestProfile.name,
      customerEmail: bookingForm.customerEmail || guestProfile.email,
      quantity: bookingForm.quantity,
      selectedSeats: bookingForm.selectedSeats,
      paymentMethod: bookingForm.paymentMethod,
      cardName: bookingForm.cardName,
      cardNumber: bookingForm.cardNumber,
      cardExpiry: bookingForm.cardExpiry,
      cardCvv: bookingForm.cardCvv,
      upiId: bookingForm.upiId,
      bankName: bookingForm.bankName,
      accountNumber: bookingForm.accountNumber,
      ifsc: bookingForm.ifsc
    });
    setStatus({
      type: "success",
      message: `Quick booking opened for ${event.name}. Complete payment details on the card.`
    });
  }

  function closeCardBooking() {
    setActiveCardBookingId(null);
    setCardBookingForm(emptyBooking);
  }

  function handleLogin(e) {
    e.preventDefault();

    const currentDefaults = loginDefaults[userRole];

    if (!currentDefaults) {
      setStatus({ type: "error", message: "Unknown role selected." });
      return;
    }

    if (userRole === "guest" && (!loginForm.guestName.trim() || !loginForm.guestEmail.trim())) {
      setStatus({ type: "error", message: "Guest login requires name and email." });
      return;
    }

    if (
      loginForm.username === currentDefaults.username &&
      loginForm.password === currentDefaults.password
    ) {
      localStorage.setItem("event-booking-auth", "true");
      localStorage.setItem("event-booking-role", userRole);

      if (userRole === "guest") {
        const guestName = loginForm.guestName.trim();
        const guestEmail = loginForm.guestEmail.trim().toLowerCase();
        localStorage.setItem("event-booking-guest-name", guestName);
        localStorage.setItem("event-booking-guest-email", guestEmail);
        setGuestProfile({ name: guestName, email: guestEmail });
        setBookingForm((prev) => ({ ...prev, customerName: guestName, customerEmail: guestEmail }));
      }

      setIsLoggedIn(true);
      setStatus({ type: "success", message: `Login successful. Welcome ${userRole === "manager" ? "manager" : "guest"}.` });
      return;
    }

    setStatus({
      type: "error",
      message: `Invalid ${userRole} login.`
    });
  }

  function logout() {
    localStorage.removeItem("event-booking-auth");
    localStorage.removeItem("event-booking-role");
    localStorage.removeItem("event-booking-guest-name");
    localStorage.removeItem("event-booking-guest-email");
    setIsLoggedIn(false);
    setLoginForm({ username: "", password: "", guestName: "", guestEmail: "" });
    setGuestProfile({ name: "", email: "" });
    setGuestFavoriteEvents([]);
    setGuestEventFilter("all");
    setGuestEventSort("soonest");
    setGuestBudgetCap("");
    setMenuOpen(false);
    setActiveAnchor("home");
    setStatus({ type: "success", message: "Logged out successfully." });
  }

  function toggleGuestFavorite(eventId) {
    setGuestFavoriteEvents((prev) =>
      prev.includes(eventId) ? prev.filter((id) => id !== eventId) : [...prev, eventId]
    );
  }

  async function createEvent(e) {
    e.preventDefault();
    setStatus({ type: "", message: "" });

    try {
      const payload = {
        ...eventForm,
        totalSeats: Number(eventForm.totalSeats),
        ticketPrice: Number(eventForm.ticketPrice),
        eventDateTime: new Date(eventForm.eventDateTime).toISOString().slice(0, 19)
      };

      const response = await fetch("/api/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.error || "Event creation failed");
      }

      setEventForm(emptyEvent);
      setEventAmountPreview(null);
      await fetchData();
      setStatus({ type: "success", message: "Event created successfully." });
    } catch (error) {
      setStatus({ type: "error", message: error.message });
    }
  }

  async function createBooking(e) {
    e.preventDefault();
    setStatus({ type: "", message: "" });

    try {
      await processBookingPayment(bookingForm);

      setBookingForm(emptyBooking);
      await fetchData();
    } catch (error) {
      setStatus({ type: "error", message: error.message });
    }
  }

  async function submitBooking({ eventId, customerName, customerEmail, quantity, paymentMethod, bookingSeatSelection }) {
    if (!customerName || !customerEmail) {
      throw new Error("Enter customer name and email.");
    }

    const payload = {
      eventId: Number(eventId),
      customerName,
      customerEmail,
      quantity: Number(quantity) || 1,
      paymentMethod: paymentMethod || "card",
      selectedSeats: bookingSeatSelection || null
    };

    const response = await fetch("/api/bookings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      const err = await response.json();
      throw new Error(err.error || "Booking failed");
    }

    return response;
  }

  async function bookEventNow(eventId) {
    setStatus({ type: "", message: "" });

    try {
      await processBookingPayment({
        eventId,
        customerName: cardBookingForm.customerName || bookingForm.customerName,
        customerEmail: cardBookingForm.customerEmail || bookingForm.customerEmail,
        quantity: cardBookingForm.quantity || bookingForm.quantity,
        selectedSeats: cardBookingForm.selectedSeats || bookingForm.selectedSeats,
        paymentMethod: cardBookingForm.paymentMethod || bookingForm.paymentMethod,
        cardName: cardBookingForm.cardName || bookingForm.cardName,
        cardNumber: cardBookingForm.cardNumber || bookingForm.cardNumber,
        cardExpiry: cardBookingForm.cardExpiry || bookingForm.cardExpiry,
        cardCvv: cardBookingForm.cardCvv || bookingForm.cardCvv,
        upiId: cardBookingForm.upiId || bookingForm.upiId,
        bankName: cardBookingForm.bankName || bookingForm.bankName,
        accountNumber: cardBookingForm.accountNumber || bookingForm.accountNumber,
        ifsc: cardBookingForm.ifsc || bookingForm.ifsc
      });

      closeCardBooking();
      await fetchData();
    } catch (error) {
      setStatus({ type: "error", message: error.message });
    }
  }

  function validatePaymentDetails(form) {
    if (form.paymentMethod === "card") {
      if (!form.cardName || !form.cardNumber || !form.cardExpiry || !form.cardCvv) {
        throw new Error("Enter card holder name, card number, expiry, and CVV.");
      }
    }

    if (form.paymentMethod === "upi") {
      if (!form.upiId) {
        throw new Error("Enter your UPI ID.");
      }
    }

    if (form.paymentMethod === "netbanking") {
      if (!form.bankName || !form.accountNumber || !form.ifsc) {
        throw new Error("Enter bank name, account number, and IFSC.");
      }
    }
  }

  function normalizeSeatSelection(selectedSeats, quantity) {
    if (!selectedSeats || !selectedSeats.trim()) {
      return "";
    }

    const seats = selectedSeats
      .split(/[\n,]+/)
      .map((seat) => seat.trim().toUpperCase())
      .filter(Boolean);

    const uniqueSeats = [...new Set(seats)];

    if (uniqueSeats.length > Number(quantity || 1)) {
      throw new Error("Selected seats cannot exceed ticket quantity.");
    }

    return uniqueSeats.join(", ");
  }

  async function processBookingPayment(form) {
    if (!isLoggedIn) {
      throw new Error("Please login first to continue.");
    }

    validatePaymentDetails(form);

    const bookingSeatSelection = normalizeSeatSelection(form.selectedSeats, form.quantity);

    setPayingCardId(Number(form.eventId));

    try {
      await new Promise((resolve) => setTimeout(resolve, 700));

      await submitBooking({
        eventId: form.eventId,
        customerName: form.customerName || guestProfile.name,
        customerEmail: form.customerEmail || guestProfile.email,
        quantity: form.quantity,
        paymentMethod: form.paymentMethod,
        bookingSeatSelection
      });

      const bookedEvent = events.find((event) => String(event.id) === String(form.eventId));

      setStatus({
        type: "success",
        message: `Payment successful via ${form.paymentMethod.toUpperCase()}. Booking confirmed.`
      });

      setBookingPopup({
        open: true,
        title: "Booking Confirmed",
        message: `${bookedEvent ? bookedEvent.name : "Event"} has been booked successfully.`,
        selectedSeats: bookingSeatSelection
      });
    } finally {
      setPayingCardId(null);
    }
  }

  function openEventEditor(event) {
    setEditingEventId(event.id);
    setEventEditForm({
      name: event.name,
      description: event.description,
      venue: event.venue,
      eventDateTime: toDateTimeLocalValue(event.eventDateTime),
      totalSeats: String(event.totalSeats),
      ticketPrice: String(event.ticketPrice)
    });
  }

  function closeEventEditor() {
    setEditingEventId(null);
    setEventEditForm(emptyEvent);
  }

  function onEventEditChange(e) {
    const { name, value } = e.target;
    setEventEditForm((prev) => ({ ...prev, [name]: value }));
  }

  async function updateEvent(e) {
    e.preventDefault();
    if (!editingEventId) {
      return;
    }

    try {
      const payload = {
        ...eventEditForm,
        totalSeats: Number(eventEditForm.totalSeats),
        ticketPrice: Number(eventEditForm.ticketPrice),
        eventDateTime: new Date(eventEditForm.eventDateTime).toISOString().slice(0, 19)
      };

      const response = await fetch(`/api/events/${editingEventId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.error || "Event update failed");
      }

      closeEventEditor();
      await fetchData();
      setStatus({ type: "success", message: "Event updated successfully." });
    } catch (error) {
      setStatus({ type: "error", message: error.message });
    }
  }

  async function deleteEvent(id, name) {
    const shouldDelete = window.confirm(`Delete event "${name}"? This action cannot be undone.`);
    if (!shouldDelete) {
      return;
    }

    try {
      const response = await fetch(`/api/events/${id}`, { method: "DELETE" });
      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.error || "Unable to delete event");
      }

      await fetchData();
      setStatus({ type: "success", message: "Event deleted." });
    } catch (error) {
      setStatus({ type: "error", message: error.message });
    }
  }

  function onGuestNewsletterSubmit(e) {
    e.preventDefault();

    if (!newsletterEmail.trim() || !newsletterEmail.includes("@")) {
      setStatus({ type: "error", message: "Enter a valid email to subscribe." });
      return;
    }

    setStatus({ type: "success", message: "Subscribed successfully for latest events and offers." });
    setNewsletterEmail("");
  }

  function paymentFields(form, setForm, compact = false) {
    return (
      <>
        <select name="paymentMethod" value={form.paymentMethod} onChange={(e) => {
          const value = e.target.value;
          setForm((prev) => ({ ...prev, paymentMethod: value }));
          onPaymentMethodChange(e);
        }}>
          <option value="card">Card</option>
          <option value="upi">UPI</option>
          <option value="netbanking">Net Banking</option>
        </select>

        {form.paymentMethod === "card" ? (
          <>
            <input name="cardName" value={form.cardName} onChange={(e) => setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }))} placeholder="Card holder name" />
            <input name="cardNumber" value={form.cardNumber} onChange={(e) => setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }))} placeholder="Card number" inputMode="numeric" />
            <div className={compact ? "payment-grid compact" : "payment-grid"}>
              <input name="cardExpiry" value={form.cardExpiry} onChange={(e) => setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }))} placeholder="MM/YY" />
              <input name="cardCvv" value={form.cardCvv} onChange={(e) => setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }))} placeholder="CVV" inputMode="numeric" />
            </div>
          </>
        ) : null}

        {form.paymentMethod === "upi" ? (
          <input name="upiId" value={form.upiId} onChange={(e) => setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }))} placeholder="UPI ID" />
        ) : null}

        {form.paymentMethod === "netbanking" ? (
          <>
            <input name="bankName" value={form.bankName} onChange={(e) => setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }))} placeholder="Bank name" />
            <input name="accountNumber" value={form.accountNumber} onChange={(e) => setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }))} placeholder="Account number" />
            <input name="ifsc" value={form.ifsc} onChange={(e) => setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }))} placeholder="IFSC code" />
          </>
        ) : null}
      </>
    );
  }

  function renderEventCard(event, showAdminActions) {
    const soldPercent = Math.max(5, Math.min(100, ((event.soldSeats || 0) / Math.max(1, event.totalSeats)) * 100));
    const isFavorite = guestFavoriteEvents.includes(event.id);

    return (
      <article
        key={event.id}
        className={`event-card ${Number(event.availableSeats) <= 0 ? "event-card-soldout" : ""}`}
      >
        <div className="ticket-ribbon">
          <span className="ticket-chip">{isEventLive(event.eventDateTime) ? "Live Now" : "Live"}</span>
          <span className="ticket-price">₹{Number(event.ticketPrice || 0).toFixed(2)}</span>
        </div>
        <h3>{event.name}</h3>
        <p>{event.description}</p>
        <div className="meta">
          <span>{event.venue}</span>
          <span>{new Date(event.eventDateTime).toLocaleString()}</span>
          <span>Available: {event.availableSeats}</span>
          <span>Sold: {event.soldSeats || 0}</span>
          <span>Total seats: {event.totalSeats}</span>
        </div>
        <div className="ticket-meter">
          <span style={{ width: `${soldPercent}%` }} />
        </div>
        <button
          type="button"
          className="card-action"
          onClick={() => openCardBooking(event)}
          disabled={Number(event.availableSeats) <= 0}
        >
          {Number(event.availableSeats) <= 0 ? "Sold Out" : "Book Ticket Now"}
        </button>

        {!showAdminActions && userRole === "guest" ? (
          <button
            type="button"
            className={`ghost guest-save-btn ${isFavorite ? "saved" : ""}`}
            onClick={() => toggleGuestFavorite(event.id)}
          >
            {isFavorite ? "Saved in Favorites" : "Save for Later"}
          </button>
        ) : null}

        {showAdminActions ? (
          <div className="card-admin-actions">
            <button type="button" className="ghost admin-btn" onClick={() => openEventEditor(event)}>
              Edit
            </button>
            <button
              type="button"
              className="ghost admin-btn danger"
              onClick={() => deleteEvent(event.id, event.name)}
            >
              Delete
            </button>
          </div>
        ) : null}

        {activeCardBookingId === event.id ? (
          <div className="card-popover">
            <div className="card-popover-header">
              <strong>Quick Book</strong>
              <button type="button" className="popover-close" onClick={closeCardBooking}>
                Close
              </button>
            </div>
            <div className="form-grid card-popover-form">
              <input
                name="customerName"
                value={userRole === "guest" ? guestProfile.name : cardBookingForm.customerName}
                onChange={onCardBookingChange}
                placeholder="Customer name"
                readOnly={userRole === "guest"}
              />
              <input
                name="customerEmail"
                type="email"
                value={userRole === "guest" ? guestProfile.email : cardBookingForm.customerEmail}
                onChange={onCardBookingChange}
                placeholder="Customer email"
                readOnly={userRole === "guest"}
              />
              <input
                name="quantity"
                type="number"
                min="1"
                value={cardBookingForm.quantity}
                onChange={onCardBookingChange}
              />
              <input
                name="selectedSeats"
                value={cardBookingForm.selectedSeats}
                onChange={onCardBookingChange}
                placeholder="Optional seats (A1, A2)"
              />
              {paymentFields(cardBookingForm, setCardBookingForm, true)}
              <button type="button" onClick={() => bookEventNow(event.id)}>
                {payingCardId === event.id ? "Processing Payment..." : "Pay & Confirm"}
              </button>
            </div>
          </div>
        ) : null}
      </article>
    );
  }

  if (!isLoggedIn) {
    return (
      <div className="login-shell">
        <div className="aurora-lines" />
        <div className="login-layout">
          <section className="login-brand-panel">
            <img src={eventifyLoginLogo} alt="Eventify" className="login-hero-logo" />
            <p className="login-tagline-big">Click. Book. Celebrate.</p>
            <p className="login-lead">
              One place to launch events, reserve seats, and keep every celebration on track.
            </p>
          </section>

          <div className="login-card login-form-panel">
            <p className="login-badge">Choose Access Mode</p>
            <p className="eyebrow">Secure Access</p>
            <h1>{userRole === "manager" ? "Manager Login" : "Guest Login"}</h1>
            <p className="subtitle">Use the appropriate role access to sign in.</p>
            <div className="role-switch" role="group" aria-label="Select login role">
              <button
                type="button"
                className={`role-btn ${userRole === "manager" ? "role-btn-active" : "ghost"}`}
                onClick={() => setUserRole("manager")}
              >
                Event Manager
              </button>
              <button
                type="button"
                className={`role-btn ${userRole === "guest" ? "role-btn-active" : "ghost"}`}
                onClick={() => setUserRole("guest")}
              >
                Guest
              </button>
            </div>
            <form className="form-grid" onSubmit={handleLogin}>
              <input name="username" value={loginForm.username} onChange={onLoginChange} placeholder="Username" required />
              <input name="password" type="password" value={loginForm.password} onChange={onLoginChange} placeholder="Password" required />
              {userRole === "guest" ? (
                <>
                  <input name="guestName" value={loginForm.guestName} onChange={onLoginChange} placeholder="Your name" required />
                  <input name="guestEmail" type="email" value={loginForm.guestEmail} onChange={onLoginChange} placeholder="Your email" required />
                </>
              ) : null}
              <button type="submit">Login</button>
            </form>
            {status.message ? (
              <p className={`status ${status.type === "error" ? "status-error" : "status-success"}`}>{status.message}</p>
            ) : null}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="app-shell">
      {isLoggedIn ? (
        <div className="app-menu-wrap" ref={menuRef}>
          <button
            type="button"
            className="app-menu-btn"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-expanded={menuOpen}
            aria-controls="app-main-menu"
            aria-label="Open menu"
          >
            Menu
          </button>
          {menuOpen ? (
            <nav className="app-menu-dropdown" id="app-main-menu" aria-label="Main menu">
              {userRole === "guest" ? (
                <>
                  <a
                    href="#home"
                    className={activeAnchor === "home" ? "menu-link active" : "menu-link"}
                    onClick={() => setMenuOpen(false)}
                  >
                    Home
                  </a>
                  <a
                    href="#about"
                    className={activeAnchor === "about" ? "menu-link active" : "menu-link"}
                    onClick={() => setMenuOpen(false)}
                  >
                    About Us
                  </a>
                  <a
                    href="#events"
                    className={activeAnchor === "events" ? "menu-link active" : "menu-link"}
                    onClick={() => setMenuOpen(false)}
                  >
                    Events
                  </a>
                  <a
                    href="#book-tickets"
                    className={activeAnchor === "book-tickets" ? "menu-link active" : "menu-link"}
                    onClick={() => setMenuOpen(false)}
                  >
                    Book Tickets
                  </a>
                  <a
                    href="#contact"
                    className={activeAnchor === "contact" ? "menu-link active" : "menu-link"}
                    onClick={() => setMenuOpen(false)}
                  >
                    Contact
                  </a>
                </>
              ) : null}
              <button type="button" className="menu-logout" onClick={logout}>Logout</button>
            </nav>
          ) : null}
        </div>
      ) : null}

      <div className="grain-overlay" />
      <div className="festival-lights" aria-hidden="true">
        <span className="light-dot" />
        <span className="light-dot" />
        <span className="light-dot" />
        <span className="light-dot" />
        <span className="light-dot" />
        <span className="light-dot" />
      </div>
      <div className="bg-blob bg-blob-a" />
      <div className="bg-blob bg-blob-b" />
      <div className="bg-blob bg-blob-c" />

      <div className="event-ticker" aria-label="Live event ticker">
        <div className="ticker-track">
          <span>Live concerts</span>
          <span>Comedy nights</span>
          <span>Tech conferences</span>
          <span>Food festivals</span>
          <span>Art exhibits</span>
          <span>Live concerts</span>
          <span>Comedy nights</span>
          <span>Tech conferences</span>
          <span>Food festivals</span>
          <span>Art exhibits</span>
        </div>
      </div>

      <header className="hero" id="home">
        <div className="hero-copy">
          <div className="brand-lockup">
            <img src={eventifyLogo} alt="Eventify" className="brand-logo" />
            <p className="brand-tagline">Click. Book. Celebrate.</p>
          </div>
          <div className="hero-row">
            <p className="eyebrow">{userRole === "manager" ? "Event Manager Console" : "Guest Experience"}</p>
          </div>
          <h1>
            {userRole === "manager"
              ? <>Run your venue like a pro. <span className="neon-word">Control every seat.</span></>
              : <>Find your next vibe. <span className="neon-word">Book in seconds.</span></>}
          </h1>
          <p className="subtitle">
            {userRole === "manager"
              ? "Create, optimize, and monitor your event pipeline in one place."
              : "Browse live events, pick seats, and secure your tickets with flexible payments."}
          </p>
          <div className="pulse-tags">
            <span>Live dashboard</span>
            <span>Real-time sync</span>
            <span>Secure checkout</span>
          </div>

          <div className="hero-mini-grid">
            <div className="stat-card stat-card-accent">
              <span>Total Events</span>
              <strong>{events.length}</strong>
            </div>
            <div className="stat-card stat-card-accent">
              <span>Upcoming</span>
              <strong>{upcomingCount}</strong>
            </div>
            <div className="stat-card stat-card-accent">
              <span>Tickets Booked</span>
              <strong>{totalTicketsBooked}</strong>
            </div>
            <div className="stat-card stat-card-accent">
              <span>High Demand</span>
              <strong>{highDemandCount}</strong>
            </div>
          </div>
        </div>

        <aside className="hero-spotlight">
          <p className="eyebrow">Spotlight</p>
          <h2>{featuredEvent ? featuredEvent.name : "No event yet"}</h2>
          <p>
            {featuredEvent
              ? `${featuredEvent.venue} · ₹${Number(featuredEvent.ticketPrice || 0).toFixed(2)} per ticket`
              : "Create the first event to light up the dashboard."}
          </p>
          {featuredEvent ? (
            <div className="spotlight-grid">
              <span>Available {featuredEvent.availableSeats}</span>
              <span>Sold {featuredEvent.soldSeats || 0}</span>
              <span>{new Date(featuredEvent.eventDateTime).toLocaleDateString()}</span>
            </div>
          ) : null}
        </aside>
      </header>

      {status.message ? (
        <p className={`status ${status.type === "error" ? "status-error" : "status-success"}`}>
          {status.message}
        </p>
      ) : null}

      <main className="layout">
        <section className="panel panel-wide desktop-insights">
          <div className="insight-pill">
            <span>Today</span>
            <strong>{todayEventsCount} event(s)</strong>
          </div>
          <div className="insight-pill">
            <span>Visible in Board</span>
            <strong>{filteredEvents.length} event(s)</strong>
          </div>
          <div className="insight-pill">
            <span>Live Availability</span>
            <strong>{events.filter((event) => Number(event.availableSeats) > 0).length} open</strong>
          </div>
        </section>

        {userRole === "manager" ? (
          <section className="panel">
            <h2>Create Event</h2>
            <form onSubmit={createEvent} className="form-grid">
              <input name="name" value={eventForm.name} onChange={onEventChange} placeholder="Event name" required />
              <input name="venue" value={eventForm.venue} onChange={onEventChange} placeholder="Venue" required />
              <textarea
                name="description"
                value={eventForm.description}
                onChange={onEventChange}
                placeholder="Description"
                required
              />
              <input
                name="eventDateTime"
                type="datetime-local"
                value={eventForm.eventDateTime}
                onChange={onEventChange}
                required
              />
              <input
                name="totalSeats"
                type="number"
                min="1"
                value={eventForm.totalSeats}
                onChange={onEventChange}
                required
              />
              <input
                name="ticketPrice"
                type="number"
                min="1"
                step="0.01"
                value={eventForm.ticketPrice}
                onChange={onEventChange}
                required
              />
              <button type="button" className="ghost" onClick={previewEventAmount}>
                Show Event Amount
              </button>
              {eventAmountPreview !== null ? (
                <div className="amount-preview">
                  <span>Amount (Seats × Price)</span>
                  <strong>₹{eventAmountPreview.toFixed(2)}</strong>
                </div>
              ) : null}
              <button type="submit">Create Event</button>
            </form>
          </section>
        ) : (
          <section className="panel guest-panel anchor-target" id="about">
            <h2>Guest Command Center</h2>
            <p className="subtitle">Welcome {guestProfile.name || "Guest"}. Discover live events, save favorites, and book faster.</p>
            <div className="guest-kpis">
              <div className="insight-pill">
                <span>Your Bookings</span>
                <strong>{guestBookings.length}</strong>
              </div>
              <div className="insight-pill">
                <span>Live Right Now</span>
                <strong>{liveNowCount}</strong>
              </div>
              <div className="insight-pill">
                <span>Saved Events</span>
                <strong>{guestFavoriteEvents.length}</strong>
              </div>
            </div>
            <div className="guest-kpis guest-kpis-secondary">
              <div className="insight-pill">
                <span>Open Seats</span>
                <strong>{events.filter((event) => Number(event.availableSeats) > 0).length}</strong>
              </div>
              <div className="insight-pill">
                <span>Total Spend</span>
                <strong>₹{guestSpendTotal.toFixed(2)}</strong>
              </div>
              <div className="insight-pill">
                <span>Suggested For You</span>
                <strong>{guestRecommendations.length}</strong>
              </div>
            </div>

            <div className="guest-event-gallery" aria-label="Event highlights for guests">
              {guestGalleryImages.map((item) => (
                <figure key={`${item.label}-guest`} className="event-gallery-card">
                  <img src={item.src} alt={item.alt} loading="lazy" />
                  <figcaption>{item.label}</figcaption>
                </figure>
              ))}
            </div>

            <div className="guest-recommendations">
              <h3>Guest-only picks</h3>
              {guestRecommendations.length > 0 ? (
                <div className="recommendation-list">
                  {guestRecommendations.map((event) => (
                    <button
                      key={event.id}
                      type="button"
                      className="ghost recommendation-item"
                      onClick={() => {
                        setBookingForm((prev) => ({ ...prev, eventId: String(event.id) }));
                        setStatus({ type: "success", message: `${event.name} selected for quick booking.` });
                      }}
                    >
                      <strong>{event.name}</strong>
                      <span>{event.venue}</span>
                      <span>₹{Number(event.ticketPrice || 0).toFixed(2)}</span>
                    </button>
                  ))}
                </div>
              ) : (
                <p className="subtitle">Save a few events to get smarter recommendations.</p>
              )}
            </div>
          </section>
        )}

        <section className="panel anchor-target" id="book-tickets">
          <h2>Book Tickets</h2>
          <form onSubmit={createBooking} className="form-grid">
            <select name="eventId" value={bookingForm.eventId} onChange={onBookingChange} required>
              <option value="">Select event</option>
              {events.map((event) => (
                <option key={event.id} value={event.id}>
                  {event.name} - ₹{Number(event.ticketPrice || 0).toFixed(2)} ({event.availableSeats} available)
                </option>
              ))}
            </select>
            <input
              name="customerName"
              value={userRole === "guest" ? guestProfile.name : bookingForm.customerName}
              onChange={onBookingChange}
              placeholder="Customer name"
              required
              readOnly={userRole === "guest"}
            />
            <input
              name="customerEmail"
              type="email"
              value={userRole === "guest" ? guestProfile.email : bookingForm.customerEmail}
              onChange={onBookingChange}
              placeholder="Customer email"
              required
              readOnly={userRole === "guest"}
            />
            <input
              name="quantity"
              type="number"
              min="1"
              value={bookingForm.quantity}
              onChange={onBookingChange}
              required
            />
            <input
              name="selectedSeats"
              value={bookingForm.selectedSeats}
              onChange={onBookingChange}
              placeholder="Optional seat selection, e.g. A1, A2"
            />
            {paymentFields(bookingForm, setBookingForm, false)}
            {selectedBookingEvent ? (
              <div className="booking-summary">
                <span>Price per ticket: ₹{Number(selectedBookingEvent.ticketPrice || 0).toFixed(2)}</span>
                <span>Available: {selectedBookingEvent.availableSeats}</span>
                <span>Sold: {selectedBookingEvent.soldSeats || 0}</span>
                <strong>Estimated total: ₹{selectedBookingTotal.toFixed(2)}</strong>
              </div>
            ) : null}
            <button type="submit">Confirm Booking</button>
          </form>
        </section>

        {userRole === "manager" ? (
          <>
            <section className="panel panel-wide">
              <div className="panel-head">
                <h2>Live Events</h2>
                <button className="ghost" onClick={fetchData} disabled={loading}>
                  {loading ? "Refreshing..." : "Refresh"}
                </button>
              </div>

              <div className="event-toolbar">
                <input
                  type="search"
                  value={eventQuery}
                  onChange={(e) => setEventQuery(e.target.value)}
                  placeholder="Search by event, venue, or description"
                />
                <select value={availabilityFilter} onChange={(e) => setAvailabilityFilter(e.target.value)}>
                  <option value="all">All availability</option>
                  <option value="available">Available</option>
                  <option value="limited">Limited seats (&lt;=20)</option>
                  <option value="soldout">Sold out</option>
                </select>
                <select value={eventSort} onChange={(e) => setEventSort(e.target.value)}>
                  <option value="soonest">Sort: Date (soonest)</option>
                  <option value="popular">Sort: Most sold</option>
                  <option value="priceLow">Sort: Price low to high</option>
                  <option value="priceHigh">Sort: Price high to low</option>
                </select>
                <button
                  type="button"
                  className="ghost"
                  onClick={() => {
                    setEventQuery("");
                    setAvailabilityFilter("all");
                    setEventSort("soonest");
                  }}
                >
                  Reset Filters
                </button>
              </div>

              <div className="event-list">
                {filteredEvents.map((event) => renderEventCard(event, true))}

                {filteredEvents.length === 0 ? (
                  <article className="empty-events">
                    <h3>No events matched your filters</h3>
                    <p>Try resetting filters or changing the search keyword.</p>
                  </article>
                ) : null}
              </div>
            </section>

            <section className="panel panel-wide">
              <div className="panel-head">
                <h2>Recent Bookings</h2>
                <span className="ghost ghost-text">Users can see who booked and how they paid</span>
              </div>
              <div className="booking-list">
                {visibleBookings.map((booking) => {
                  const event = events.find((item) => item.id === booking.eventId);
                  return (
                    <article key={booking.id} className="booking-card">
                      <strong>{booking.customerName}</strong>
                      <span>{booking.customerEmail}</span>
                      <span>{event ? event.name : `Event #${booking.eventId}`}</span>
                      <span>Qty: {booking.quantity}</span>
                      <span>Seats: {booking.selectedSeats || "Auto-assigned"}</span>
                      <span>Payment: {String(booking.paymentMethod || "-").toUpperCase()}</span>
                      <span>Status: {booking.status}</span>
                    </article>
                  );
                })}
              </div>
            </section>
          </>
        ) : (
          <>
            <section className="panel panel-wide anchor-target" id="events">
              <div className="panel-head">
                <h2>Live Events For Guests</h2>
                <button className="ghost" onClick={fetchData} disabled={loading}>
                  {loading ? "Refreshing..." : "Refresh Live Feed"}
                </button>
              </div>

              <div className="event-toolbar guest-toolbar">
                <select value={guestEventFilter} onChange={(e) => setGuestEventFilter(e.target.value)}>
                  <option value="all">All events</option>
                  <option value="live">Live now</option>
                  <option value="today">Today</option>
                  <option value="available">Available seats only</option>
                  <option value="saved">Saved events</option>
                </select>
                <select value={guestEventSort} onChange={(e) => setGuestEventSort(e.target.value)}>
                  <option value="soonest">Sort: Date (soonest)</option>
                  <option value="popular">Sort: Most sold</option>
                  <option value="priceLow">Sort: Price low to high</option>
                  <option value="priceHigh">Sort: Price high to low</option>
                </select>
                <input
                  type="number"
                  min="0"
                  value={guestBudgetCap}
                  onChange={(e) => setGuestBudgetCap(e.target.value)}
                  placeholder="Budget cap (₹)"
                />
                <button
                  type="button"
                  className="ghost"
                  onClick={() => {
                    setGuestEventFilter("all");
                    setGuestEventSort("soonest");
                    setGuestBudgetCap("");
                  }}
                >
                  Reset Guest Filters
                </button>
              </div>

              <div className="event-list">
                {guestVisibleEvents.map((event) => renderEventCard(event, false))}
              </div>

              {guestVisibleEvents.length === 0 ? (
                <article className="empty-events">
                  <h3>No live events matched your guest filters</h3>
                  <p>Try relaxing filters or removing your budget cap.</p>
                </article>
              ) : null}
            </section>

            <section className="panel panel-wide">
              <div className="panel-head">
                <h2>Your Recent Bookings</h2>
                <span className="ghost ghost-text">Guest-only history with payment details</span>
              </div>
              <div className="booking-list">
                {guestBookings.length > 0 ? guestBookings.slice(0, 8).map((booking) => {
                  const event = events.find((item) => item.id === booking.eventId);
                  return (
                    <article key={booking.id} className="booking-card">
                      <strong>{event ? event.name : `Event #${booking.eventId}`}</strong>
                      <span>Booked by: {booking.customerName}</span>
                      <span>Qty: {booking.quantity}</span>
                      <span>Seats: {booking.selectedSeats || "Auto-assigned"}</span>
                      <span>Payment: {String(booking.paymentMethod || "-").toUpperCase()}</span>
                      <span>Status: {booking.status}</span>
                      <span>Total: ₹{Number(booking.totalAmount || 0).toFixed(2)}</span>
                    </article>
                  );
                }) : (
                  <article className="empty-events">
                    <h3>No bookings yet</h3>
                    <p>Pick an event above and book your first ticket.</p>
                  </article>
                )}
              </div>
            </section>
          </>
        )}
      </main>

      {userRole === "guest" ? (
        <footer className="guest-footer" aria-label="Eventify footer">
          <div className="guest-footer-grid">
            <section className="footer-block">
              <div className="footer-brand">
                <img src={eventifyLogo} alt="Eventify" className="footer-logo" />
              </div>
              <p className="footer-description">
                Eventify - Book and manage events easily with a smart, seamless platform.
              </p>
            </section>

            <section className="footer-block">
              <h3>Quick Links</h3>
              <ul className="footer-links">
                <li><a href="#home" className={activeAnchor === "home" ? "active-footer-link" : ""}>Home</a></li>
                <li><a href="#about" className={activeAnchor === "about" ? "active-footer-link" : ""}>About Us</a></li>
                <li><a href="#events" className={activeAnchor === "events" ? "active-footer-link" : ""}>Events</a></li>
                <li><a href="#book-tickets" className={activeAnchor === "book-tickets" ? "active-footer-link" : ""}>Book Tickets</a></li>
                <li><a href="#contact" className={activeAnchor === "contact" ? "active-footer-link" : ""}>Contact</a></li>
              </ul>
            </section>

            <section className="footer-block anchor-target" id="about-us-footer">
              <h3>About Us</h3>
              <p className="footer-description">
                Eventify helps people discover, book, and manage events with confidence. We focus on fast booking,
                secure payments, and a simple guest experience from start to celebration.
              </p>
            </section>

            <section className="footer-block">
              <h3>Services</h3>
              <ul className="footer-links">
                <li>Event Booking</li>
                <li>Ticket Management</li>
                <li>Event Scheduling</li>
                <li>Online Payments</li>
              </ul>
            </section>

            <section className="footer-block anchor-target" id="contact">
              <h3>Contact Information</h3>
              <ul className="footer-links">
                <li>Email: support@eventify.com</li>
                <li>Phone: +91 98765 43210</li>
                <li>Location: Chennai, India</li>
              </ul>
            </section>

            <section className="footer-block">
              <h3>Social Media</h3>
              <div className="social-links" aria-label="Social media links">
                {socialMediaLinks.map((item) => (
                  <a key={item.name} href={item.href} target="_blank" rel="noreferrer" aria-label={item.name}>
                    <img src={item.icon} alt="" aria-hidden="true" />
                    <span>{item.name}</span>
                  </a>
                ))}
              </div>
            </section>

            <section className="footer-block">
              <h3>Newsletter</h3>
              <p className="footer-note">Subscribe for latest events & offers</p>
              <form className="newsletter-form" onSubmit={onGuestNewsletterSubmit}>
                <input
                  type="email"
                  value={newsletterEmail}
                  onChange={(e) => setNewsletterEmail(e.target.value)}
                  placeholder="Enter your email"
                  aria-label="Newsletter email"
                />
                <button type="submit">Subscribe</button>
              </form>
            </section>
          </div>

          <div className="footer-legal">
            <a href="#privacy-policy">Privacy Policy</a>
            <a href="#terms-conditions">Terms & Conditions</a>
            <a href="#refund-policy">Refund Policy</a>
          </div>

          <div className="footer-policy-grid">
            <section className="footer-policy-card anchor-target" id="privacy-policy">
              <h4>Privacy Policy</h4>
              <p>
                We use your booking details only to confirm tickets, support event access, and improve platform experience.
              </p>
            </section>
            <section className="footer-policy-card anchor-target" id="terms-conditions">
              <h4>Terms & Conditions</h4>
              <p>
                Ticket bookings are subject to event availability, organizer rules, and payment verification at checkout.
              </p>
            </section>
            <section className="footer-policy-card anchor-target" id="refund-policy">
              <h4>Refund Policy</h4>
              <p>
                Refunds depend on organizer cancellation terms and approved requests submitted before event cut-off time.
              </p>
            </section>
          </div>

          <p className="footer-copy">© 2026 Eventify. All Rights Reserved.</p>
        </footer>
      ) : null}

      {bookingPopup.open ? (
        <div className="modal-backdrop" onClick={() => setBookingPopup({ open: false, title: "", message: "", selectedSeats: "" })}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <h2>{bookingPopup.title}</h2>
            <p>{bookingPopup.message}</p>
            <p className="modal-detail">
              Seats: {bookingPopup.selectedSeats ? bookingPopup.selectedSeats : "Auto-assigned at venue"}
            </p>
            <button
              type="button"
              onClick={() => setBookingPopup({ open: false, title: "", message: "", selectedSeats: "" })}
            >
              Close
            </button>
          </div>
        </div>
      ) : null}

      {editingEventId ? (
        <div className="modal-backdrop" onClick={closeEventEditor}>
          <div className="modal-card modal-card-wide" onClick={(e) => e.stopPropagation()}>
            <h2>Update Event</h2>
            <form className="form-grid" onSubmit={updateEvent}>
              <input name="name" value={eventEditForm.name} onChange={onEventEditChange} placeholder="Event name" required />
              <input name="venue" value={eventEditForm.venue} onChange={onEventEditChange} placeholder="Venue" required />
              <textarea
                name="description"
                value={eventEditForm.description}
                onChange={onEventEditChange}
                placeholder="Description"
                required
              />
              <input
                name="eventDateTime"
                type="datetime-local"
                value={eventEditForm.eventDateTime}
                onChange={onEventEditChange}
                required
              />
              <input
                name="totalSeats"
                type="number"
                min="1"
                value={eventEditForm.totalSeats}
                onChange={onEventEditChange}
                required
              />
              <input
                name="ticketPrice"
                type="number"
                min="1"
                step="0.01"
                value={eventEditForm.ticketPrice}
                onChange={onEventEditChange}
                required
              />
              <div className="modal-actions">
                <button type="button" className="ghost" onClick={closeEventEditor}>Cancel</button>
                <button type="submit">Save Changes</button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export default App;
