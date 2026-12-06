export type Role = "member" | "admin";
export type Profile = {
  id: string;
  full_name: string;
  email: string;
  role: Role;
  plan_id: string | null;
};
export type GymClass = {
  id: string;
  title: string;
  coach: string;
  room: string;
  starts_at: string;
  duration_min: number;
  capacity: number;
  booked_count: number;
};
export type Booking = {
  id: string;
  class_id: string;
  user_id: string;
  status: "booked" | "cancelled";
  checked_in: boolean;
  created_at: string;
};
export type Plan = {
  id: string;
  name: string;
  price_egp: number;
  classes_per_week: number;
  perks: string[];
};
export type Attendee = {
  booking_id: string;
  user_id: string;
  full_name: string;
  email: string;
  checked_in: boolean;
};
export type MemberRow = Profile & { active_bookings: number };
export type Branding = { logo_url: string | null; og_url: string | null };

export const PLANS: Plan[] = [
  {
    id: "basic",
    name: "Basic",
    price_egp: 600,
    classes_per_week: 2,
    perks: ["2 classes a week", "Locker room", "Free first week"],
  },
  {
    id: "plus",
    name: "Plus",
    price_egp: 950,
    classes_per_week: 5,
    perks: ["5 classes a week", "Guest pass monthly", "Priority booking"],
  },
  {
    id: "unlimited",
    name: "Unlimited",
    price_egp: 1400,
    classes_per_week: 99,
    perks: ["Unlimited classes", "Two guest passes", "Coach check-in"],
  },
];
