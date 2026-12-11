// Uart Print
int uart_putc(int c) {
    *(char*)0x8C0001 = c;
}

int c_main() {
    uart_putc('H');
    uart_putc('i');
    uart_putc(' ');
    uart_putc('s');
    uart_putc('c');
    uart_putc('r');
    uart_putc('a');
    uart_putc('t');
    uart_putc('c');
    uart_putc('h');
    uart_putc(' ');
    uart_putc('f');
    uart_putc('r');
    uart_putc('o');
    uart_putc('m');
    uart_putc(' ');
    uart_putc('C');
    uart_putc('!');
}