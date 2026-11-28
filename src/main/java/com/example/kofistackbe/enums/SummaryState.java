package com.example.kofistackbe.enums;

public enum SummaryState {
        REQUESTED("Požiadavka odoslaná"),
        PENDING("Čaká sa na odpoveď"),
        DONE("Hotovo"),
        FAILED("Nastala chyba");

        private final String displayName;

        SummaryState(String displayName) {
            this.displayName = displayName;
        }

        public String getDisplayName() {
            return displayName;
        }
}
