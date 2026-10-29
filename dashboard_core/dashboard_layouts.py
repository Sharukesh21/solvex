class DashboardLayouts:
    @staticmethod
    def get_layout(screen="large"):
        if screen == "large":
            return [3, 5, 2]
        if screen == "tablet":
            return [1, 1]
        return [1]
