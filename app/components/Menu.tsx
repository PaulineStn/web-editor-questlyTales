"use client";

import { useState } from "react";
import AppBar from "@mui/material/AppBar";
import Box from "@mui/material/Box";
import Toolbar from "@mui/material/Toolbar";
import IconButton from "@mui/material/IconButton";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import Button from "@mui/material/Button";
import Link from "next/link";

const pages = [
  { name: "Accueil", href: "/" },
  { name: "Fonctionnalités", href: "/features" },
  { name: "À propos", href: "/about" },
  { name: "Contact", href: "/contact" },
  { name: "Se connecter", href: "/login" },
];

export default function ResponsiveMenu() {
  return (
    <Box
      sx={{
        width: 220,
        minHeight: "100vh",
        backgroundColor: "#1565c0",
        paddingTop: "1rem",
        display: "flex",
        flexDirection: "column",
        gap: 1,
      }}
    >
      {pages.map((page) => (
        <Button
          key={page.name}
          component={Link}
          href={page.href}
          sx={{ color: "#fff", justifyContent: "flex-start", paddingLeft: "1rem" }}
        >
          {page.name}
        </Button>
      ))}
    </Box>
  );
}
