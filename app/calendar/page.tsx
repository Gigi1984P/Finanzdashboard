'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export default function CalendarPage() {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Kalender</h1>
      <Card>
        <CardHeader>
          <CardTitle>Übersicht</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">Kalender-Funktion wird mit CalendarJS integriert.</p>
        </CardContent>
      </Card>
    </div>
  );
}
