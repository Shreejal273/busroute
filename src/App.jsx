import { Routes, Route } from "react-router-dom";

import Layout from "./Layout";
import AdminLayout from "./pages/admin/AdminLayout";

import Homepage from "./pages/home/Homepage";
import FindBuses from "./pages/findBuses/FindBuses";
import SeatSelection from "./pages/seatSelection/SeatSelection";
import PassengerDetails from "./pages/passengerDetails/PassengerDetails";
import BookingSummary from "./pages/bookingSummary/BookingSummary";
import Payment from "./pages/payment/Payment";
import MockPayment from "./pages/payment/MockPayment";
import PaymentResult from "./pages/payment/PaymentResult";
import BookingConfirmation from "./pages/bookingConfirmation/BookingConfirmation";
import Bookings from "./pages/bookings/Bookings";
import Dashboard from "./pages/dashboard/Dashboard";
import BookingDetails from "./pages/bookingDetails/BookingDetails";

import Account from "./pages/account/Account";
import Notifications from "./pages/notifications/Notifications";

import Login from "./pages/login/Login";
import Register from "./pages/register/Register";

import Contact from "./components/contact/Contact";
import About from "./components/about/About";

import Admin from "./pages/admin/Admin";
import BusesManage from "./pages/admin/page/BusesManage";
import RoutesManage from "./pages/admin/page/RoutesManage";
import StopLocations from "./pages/admin/page/StopLocations";
import BookedManage from "./pages/admin/page/BookedManage";
import UserManage from "./pages/admin/page/UserManage";
import SchedulesManage from "./pages/admin/page/SchedulesManage";
import Reports from "./pages/admin/page/Reports";
import NotificationsManage from "./pages/admin/page/NotificationsManage";
import DriversManage from "./pages/admin/page/DriversManage";

import Driver from "./pages/driver/Driver";
import DriverProfile from "./pages/driver/DriverProfile";
import DriverTrips from "./pages/driver/DriverTrips";
import DriverTripDetails from "./pages/driver/DriverTripDetails";

export default function App() {
  return (
    <Routes>
      <Route path="/payment-result" element={<PaymentResult />} />

      <Route path="/" element={<Layout />}>
        <Route index element={<Homepage />} />

        <Route path="dashboard" element={<Dashboard />} />
        <Route path="find-buses" element={<FindBuses />} />
        <Route path="seat-selection" element={<SeatSelection />} />
        <Route path="passenger-details" element={<PassengerDetails />} />
        <Route path="booking-summary" element={<BookingSummary />} />
        <Route path="payment" element={<Payment />} />
        <Route path="mock-payment" element={<MockPayment />} />

        <Route path="booking-confirmation" element={<BookingConfirmation />} />
        <Route
          path="booking-confirmation/:bookingId"
          element={<BookingConfirmation />}
        />

        <Route path="bookings" element={<Bookings />} />
        <Route path="booking-details/:bookingId" element={<BookingDetails />} />

        <Route path="account" element={<Account />} />
        <Route path="notifications" element={<Notifications />} />

        <Route path="login" element={<Login />} />
        <Route path="register" element={<Register />} />

        <Route path="contact" element={<Contact />} />
        <Route path="about" element={<About />} />
      </Route>

      <Route path="/admin" element={<AdminLayout />}>
        <Route index element={<Admin />} />
        <Route path="buses" element={<BusesManage />} />
        <Route path="routes" element={<RoutesManage />} />
        <Route path="stop-locations" element={<StopLocations />} />
        <Route path="schedules" element={<SchedulesManage />} />
        <Route path="bookings" element={<BookedManage />} />
        <Route path="users" element={<UserManage />} />
        <Route path="drivers" element={<DriversManage />} />
        <Route path="reports" element={<Reports />} />
        <Route path="notifications" element={<NotificationsManage />} />
      </Route>

      <Route path="/driver" element={<Driver />} />
      <Route path="/driver/profile" element={<DriverProfile />} />
      <Route path="/driver/trips" element={<DriverTrips />} />
      <Route path="/driver/trips/:scheduleId" element={<DriverTripDetails />} />
    </Routes>
  );
}
