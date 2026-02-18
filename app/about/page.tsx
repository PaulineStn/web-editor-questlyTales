"use client";

import { Box, Typography, Card, CardContent, Grid } from "@mui/material";

export default function AboutPage() {
  return (
    <Box sx={{ padding: 4 }}>
      {/* Titre de la page */}
      <Typography variant="h3" gutterBottom>
        À propos de notre site
      </Typography>
      <Typography variant="body1">
        Bienvenue sur notre site Next.js ! Nous avons conçu cette interface pour
        démontrer un layout moderne avec Header, Menu, Footer et une architecture
        scalable pour vos projets React/Next.js.
      </Typography>

      {/* Section équipe ou fonctionnalités */}
      <Typography variant="h4" gutterBottom sx={{ marginTop: 4 }}>
        Nos fonctionnalités clés
      </Typography>

      <Grid container spacing={2}>
        <Grid item xs={12} md={4}>
          <Card>
            <CardContent>
              <Typography variant="h6">Navigation intuitive</Typography>
              <Typography variant="body2">
                Menu vertical, responsive et facile à utiliser pour tous les utilisateurs.
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={4}>
          <Card>
            <CardContent>
              <Typography variant="h6">Composants réutilisables</Typography>
              <Typography variant="body2">
                Tous les composants sont modulaires et peuvent être réutilisés dans plusieurs pages.
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={4}>
          <Card>
            <CardContent>
              <Typography variant="h6">Performances optimisées</Typography>
              <Typography variant="body2">
                Next.js gère le rendu serveur pour des temps de chargement rapides et un SEO performant.
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Section Contact ou infos supplémentaires */}
      <Typography variant="h4" gutterBottom sx={{ marginTop: 4 }}>
        Notre mission
      </Typography>
      <Typography variant="body1">
        Créer des interfaces web modernes, réactives et faciles à maintenir, en utilisant
        les meilleures pratiques React et Next.js.
      </Typography>
    </Box>
  );
}
