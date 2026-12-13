char mesg;

// Uart Print
int uart_putc(int c) {
    *(char*)0x8C0001 = c;
}

// Uart Print
int uart_print(char* str) {
    char* l = str;
    while (*l) {
        char x = *l;
        uart_putc(x);
        l = l + 1;
    }
}

int c_main() {
    uart_print(&mesg);
}