export interface TripPreset {
  id: string;
  label: string;
  sentence: string;
  tag: string;
}

export const TRIP_PRESETS: TripPreset[] = [
  {
    id: 'alpine-lake',
    label: 'Alpine lake weekend',
    sentence: 'Alpine lake Saturday to Sunday with skis, snow expected near Tegernsee',
    tag: 'Winter · 2 days',
  },
  {
    id: 'moving-sofa',
    label: 'Moving across town',
    sentence: 'Moving a 3-seat sofa and 15 boxes across Munich this Saturday for 5 hours',
    tag: 'Cargo · 5 hours',
  },
  {
    id: 'airport-sprint',
    label: 'Fast airport run',
    sentence: 'Need a fast car to Munich Airport tomorrow morning, one carry-on bag',
    tag: 'Sport · 1 day',
  },
  {
    id: 'christmas-home',
    label: 'Christmas drive home',
    sentence: 'Driving home for Christmas, 400 km each way, 4 days with luggage and gifts',
    tag: 'Long drive · 4 days',
  },
];
