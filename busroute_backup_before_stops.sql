--
-- PostgreSQL database dump
--

\restrict cDGMQeuFiKC3Vdsm7WMb7R8svNlja5BP55RN9rP0w4jEufyvTfDz17QSGUlQQaN

-- Dumped from database version 18.6
-- Dumped by pg_dump version 18.6

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: booking_seats; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.booking_seats (
    booking_seat_id integer NOT NULL,
    booking_id integer NOT NULL,
    seat_number character varying(10) NOT NULL
);


ALTER TABLE public.booking_seats OWNER TO postgres;

--
-- Name: booking_seats_booking_seat_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.booking_seats_booking_seat_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.booking_seats_booking_seat_id_seq OWNER TO postgres;

--
-- Name: booking_seats_booking_seat_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.booking_seats_booking_seat_id_seq OWNED BY public.booking_seats.booking_seat_id;


--
-- Name: bookings; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.bookings (
    booking_id integer NOT NULL,
    user_id integer NOT NULL,
    schedule_id integer NOT NULL,
    travel_date date NOT NULL,
    total_fare numeric(10,2) NOT NULL,
    booking_status character varying(20) DEFAULT 'confirmed'::character varying,
    payment_status character varying(20) DEFAULT 'pending'::character varying,
    payment_method character varying(30),
    booking_date timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.bookings OWNER TO postgres;

--
-- Name: bookings_booking_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.bookings_booking_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.bookings_booking_id_seq OWNER TO postgres;

--
-- Name: bookings_booking_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.bookings_booking_id_seq OWNED BY public.bookings.booking_id;


--
-- Name: buses; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.buses (
    bus_id integer NOT NULL,
    bus_number character varying(30) NOT NULL,
    operator_name character varying(100) NOT NULL,
    bus_type character varying(50) NOT NULL,
    total_seats integer NOT NULL,
    facilities text,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.buses OWNER TO postgres;

--
-- Name: buses_bus_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.buses_bus_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.buses_bus_id_seq OWNER TO postgres;

--
-- Name: buses_bus_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.buses_bus_id_seq OWNED BY public.buses.bus_id;


--
-- Name: routes; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.routes (
    route_id integer NOT NULL,
    origin character varying(100) NOT NULL,
    destination character varying(100) NOT NULL,
    distance_km numeric(8,2),
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.routes OWNER TO postgres;

--
-- Name: routes_route_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.routes_route_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.routes_route_id_seq OWNER TO postgres;

--
-- Name: routes_route_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.routes_route_id_seq OWNED BY public.routes.route_id;


--
-- Name: schedules; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.schedules (
    schedule_id integer NOT NULL,
    bus_id integer NOT NULL,
    route_id integer NOT NULL,
    departure_time time without time zone NOT NULL,
    arrival_time time without time zone NOT NULL,
    fare numeric(10,2) NOT NULL
);


ALTER TABLE public.schedules OWNER TO postgres;

--
-- Name: schedules_schedule_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.schedules_schedule_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.schedules_schedule_id_seq OWNER TO postgres;

--
-- Name: schedules_schedule_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.schedules_schedule_id_seq OWNED BY public.schedules.schedule_id;


--
-- Name: users; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.users (
    user_id integer NOT NULL,
    first_name character varying(50) NOT NULL,
    last_name character varying(50) NOT NULL,
    username character varying(50) NOT NULL,
    mobile character varying(15) NOT NULL,
    password_hash text NOT NULL,
    role character varying(20) DEFAULT 'passenger'::character varying NOT NULL,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.users OWNER TO postgres;

--
-- Name: users_user_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.users_user_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.users_user_id_seq OWNER TO postgres;

--
-- Name: users_user_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.users_user_id_seq OWNED BY public.users.user_id;


--
-- Name: booking_seats booking_seat_id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.booking_seats ALTER COLUMN booking_seat_id SET DEFAULT nextval('public.booking_seats_booking_seat_id_seq'::regclass);


--
-- Name: bookings booking_id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.bookings ALTER COLUMN booking_id SET DEFAULT nextval('public.bookings_booking_id_seq'::regclass);


--
-- Name: buses bus_id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.buses ALTER COLUMN bus_id SET DEFAULT nextval('public.buses_bus_id_seq'::regclass);


--
-- Name: routes route_id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.routes ALTER COLUMN route_id SET DEFAULT nextval('public.routes_route_id_seq'::regclass);


--
-- Name: schedules schedule_id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.schedules ALTER COLUMN schedule_id SET DEFAULT nextval('public.schedules_schedule_id_seq'::regclass);


--
-- Name: users user_id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users ALTER COLUMN user_id SET DEFAULT nextval('public.users_user_id_seq'::regclass);


--
-- Data for Name: booking_seats; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.booking_seats (booking_seat_id, booking_id, seat_number) FROM stdin;
1	1	5
2	2	5
3	4	10
4	5	1
5	6	18
6	7	2
7	8	6
8	9	3
9	10	4
10	11	1
11	12	2
12	13	1
13	14	2
\.


--
-- Data for Name: bookings; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.bookings (booking_id, user_id, schedule_id, travel_date, total_fare, booking_status, payment_status, payment_method, booking_date) FROM stdin;
1	1	1	2026-09-12	1200.00	confirmed	paid	cash	2026-09-12 01:11:13.654932
2	1	2	2026-09-12	1000.00	confirmed	paid	cash	2026-09-12 01:15:06.584432
9	2	1	2026-09-15	1200.00	cancelled	paid	esewa	2026-09-12 04:08:26.074592
6	2	1	2026-09-14	1200.00	cancelled	paid	esewa	2026-09-12 02:59:13.384081
8	2	1	2026-09-13	1200.00	cancelled	paid	esewa	2026-09-12 04:01:32.233807
4	2	2	2026-09-11	1000.00	cancelled	paid	cash	2026-09-12 01:24:56.900158
5	2	1	2026-09-12	1200.00	cancelled	paid	esewa	2026-09-12 02:48:43.479014
7	2	1	2026-09-12	1200.00	cancelled	paid	esewa	2026-09-12 03:20:07.632066
10	2	1	2026-09-12	1200.00	confirmed	paid	khalti	2026-09-12 04:40:02.792776
11	2	1	2026-09-12	1200.00	confirmed	paid	esewa	2026-09-12 08:26:03.060682
12	2	1	2026-09-15	1200.00	cancelled	paid	khalti	2026-09-13 10:11:15.957991
13	2	1	2026-10-03	1200.00	confirmed	paid	khalti	2026-10-02 21:49:39.287353
14	2	1	2026-10-06	1200.00	confirmed	paid	esewa	2026-10-02 22:34:58.580844
\.


--
-- Data for Name: buses; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.buses (bus_id, bus_number, operator_name, bus_type, total_seats, facilities, created_at) FROM stdin;
1	BA-01-001-KHA	BusRoute Express	Deluxe	40	AC, WiFi, Charging	2026-09-11 23:33:21.809665
2	BA-02-002-KHA	Mountain Travels	Tourist	35	AC, Charging	2026-09-11 23:33:21.809665
3	BA-03-003-KHA	Kathmandu Hiace Travels	Hiace	15	AC, Charging	2026-09-12 02:06:50.965059
5	BA-01-001 KBA	Test travel	Tourist	35	AC, Wifi, Charging	2026-09-12 10:20:19.379881
6	BA-01-022 KBA	Sane	Tourist	35	AC, Wifi,Charging	2026-10-02 20:00:44.982064
\.


--
-- Data for Name: routes; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.routes (route_id, origin, destination, distance_km, created_at) FROM stdin;
1	Kathmandu	Pokhara	200.00	2026-09-11 23:34:00.68525
2	Kathmandu	Chitwan	150.00	2026-09-11 23:34:00.68525
3	Kathmandu	Butwal	250.00	2026-09-11 23:34:00.68525
\.


--
-- Data for Name: schedules; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.schedules (schedule_id, bus_id, route_id, departure_time, arrival_time, fare) FROM stdin;
1	1	1	07:00:00	14:00:00	1200.00
2	2	1	08:00:00	15:00:00	1000.00
5	3	1	09:00:00	16:00:00	900.00
7	5	1	20:18:00	08:18:00	1000.00
8	5	1	20:19:00	20:19:00	900.00
\.


--
-- Data for Name: users; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.users (user_id, first_name, last_name, username, mobile, password_hash, role, created_at) FROM stdin;
1	Test	User	testuser	9812345678	$2b$10$G9fafhD4YIbdLv8bEsktCeZU85E8lS65gY67eJ5LWzs77xYCbBf/2	passenger	2026-09-11 23:49:44.051664
2	shreejal	maharjan	Shreejal27	9887654321	$2b$10$vRHNX8CFnqypaAwdXh7zfuorXhBfHKR6iaXpY4fM7uTyWjVITcguK	passenger	2026-09-12 00:36:41.959626
3	Admin	User	admin	9876543219	$2b$10$jmL59qKA1.e6xkAG3du3/uOYmQh6Kx2aLBDyN1FAHEflgWZeEhBsW	admin	2026-09-12 04:52:48.336858
4	ab	cd	Abcd	9874456234	$2b$10$kvHTJccJE7wLwpCqvTJhWuIQvYDPkqKeL1oHadIUEgxRWbb9S.KD.	passenger	2026-09-13 08:11:54.519325
5	admin1	2	admin1	9849994922	$2b$10$Zl8u9WGSEFdG/KQ3U.9u8uAHo8nU.Dky9lBc.n4kURE4Ii1cD5216	admin	2026-10-01 09:41:52.59614
\.


--
-- Name: booking_seats_booking_seat_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.booking_seats_booking_seat_id_seq', 13, true);


--
-- Name: bookings_booking_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.bookings_booking_id_seq', 14, true);


--
-- Name: buses_bus_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.buses_bus_id_seq', 6, true);


--
-- Name: routes_route_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.routes_route_id_seq', 3, true);


--
-- Name: schedules_schedule_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.schedules_schedule_id_seq', 8, true);


--
-- Name: users_user_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.users_user_id_seq', 5, true);


--
-- Name: booking_seats booking_seats_booking_id_seat_number_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.booking_seats
    ADD CONSTRAINT booking_seats_booking_id_seat_number_key UNIQUE (booking_id, seat_number);


--
-- Name: booking_seats booking_seats_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.booking_seats
    ADD CONSTRAINT booking_seats_pkey PRIMARY KEY (booking_seat_id);


--
-- Name: bookings bookings_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.bookings
    ADD CONSTRAINT bookings_pkey PRIMARY KEY (booking_id);


--
-- Name: buses buses_bus_number_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.buses
    ADD CONSTRAINT buses_bus_number_key UNIQUE (bus_number);


--
-- Name: buses buses_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.buses
    ADD CONSTRAINT buses_pkey PRIMARY KEY (bus_id);


--
-- Name: routes routes_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.routes
    ADD CONSTRAINT routes_pkey PRIMARY KEY (route_id);


--
-- Name: schedules schedules_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.schedules
    ADD CONSTRAINT schedules_pkey PRIMARY KEY (schedule_id);


--
-- Name: buses unique_bus_number; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.buses
    ADD CONSTRAINT unique_bus_number UNIQUE (bus_number);


--
-- Name: users users_mobile_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_mobile_key UNIQUE (mobile);


--
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (user_id);


--
-- Name: users users_username_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_username_key UNIQUE (username);


--
-- Name: booking_seats booking_seats_booking_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.booking_seats
    ADD CONSTRAINT booking_seats_booking_id_fkey FOREIGN KEY (booking_id) REFERENCES public.bookings(booking_id) ON DELETE CASCADE;


--
-- Name: bookings bookings_schedule_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.bookings
    ADD CONSTRAINT bookings_schedule_id_fkey FOREIGN KEY (schedule_id) REFERENCES public.schedules(schedule_id);


--
-- Name: bookings bookings_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.bookings
    ADD CONSTRAINT bookings_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id);


--
-- Name: schedules schedules_bus_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.schedules
    ADD CONSTRAINT schedules_bus_id_fkey FOREIGN KEY (bus_id) REFERENCES public.buses(bus_id) ON DELETE CASCADE;


--
-- Name: schedules schedules_route_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.schedules
    ADD CONSTRAINT schedules_route_id_fkey FOREIGN KEY (route_id) REFERENCES public.routes(route_id) ON DELETE CASCADE;


--
-- PostgreSQL database dump complete
--

\unrestrict cDGMQeuFiKC3Vdsm7WMb7R8svNlja5BP55RN9rP0w4jEufyvTfDz17QSGUlQQaN

