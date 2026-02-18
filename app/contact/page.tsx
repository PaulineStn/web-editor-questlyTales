"use client";

import { Box, Typography, Card, CardContent, Grid } from "@mui/material";

export default function ContactPage() {
  return (
    <Box sx={{ padding: 4 }}>
      {/* Titre de la page */}
      <Typography variant="h3" gutterBottom>
        Contact
      </Typography>
      <Typography variant="body1">
        Jackson Léo
        Passeron Adrien
        Steichen Pauline
      </Typography>

    </Box>
  );
}
