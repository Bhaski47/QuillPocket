package com.quillpocket.backend.service;


import com.quillpocket.backend.dto.calendar.CalendarRequest;
import com.quillpocket.backend.dto.calendar.AllCalendarResponseDTO;
import com.quillpocket.backend.dto.calendar.CalendarResponse;

import java.util.List;

public interface CalendarService {
    List<CalendarResponse> getListOfCalendarDetails(CalendarRequest calendarRequest, String token);
}
