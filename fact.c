// n!, ex: fact(5) = 120, fact(3) = 6
int fact(int n) {
    if (n <= 1) {
        return 1;
    }
    return n * fact(n - 1);
}