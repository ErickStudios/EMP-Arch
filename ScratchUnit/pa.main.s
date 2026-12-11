uart_putc:
swn %lnk %sp+%z $0 $4
swn %x %sp+%z $0 $4
swn %y %sp+%z $0 $4
swn %w %sp+%z $0 $4
mxl %n $20
lw %x %sp+%n
li %a $9175041
sb %x %a+%z
lwp %w %sp+%z $1 $4
lwp %y %sp+%z $1 $4
lwp %x %sp+%z $1 $4
lwp %lnk %sp+%z $1 $4
jf %lnk %z $0
c_main:
swn %lnk %sp+%z $0 $4
swn %x %sp+%z $0 $4
swn %y %sp+%z $0 $4
swn %w %sp+%z $0 $4
swn %lnk %sp+%z $0 $4
mxl %x $72
swn %x %sp+%z $0 $4
adr %lnk $uart_putc
jf %lnk %z $0
addi %sp %sp $4
lwp %lnk %sp+%z $1 $4
swn %lnk %sp+%z $0 $4
mxl %x $105
swn %x %sp+%z $0 $4
adr %lnk $uart_putc
jf %lnk %z $0
addi %sp %sp $4
lwp %lnk %sp+%z $1 $4
swn %lnk %sp+%z $0 $4
mxl %x $32
swn %x %sp+%z $0 $4
adr %lnk $uart_putc
jf %lnk %z $0
addi %sp %sp $4
lwp %lnk %sp+%z $1 $4
swn %lnk %sp+%z $0 $4
mxl %x $115
swn %x %sp+%z $0 $4
adr %lnk $uart_putc
jf %lnk %z $0
addi %sp %sp $4
lwp %lnk %sp+%z $1 $4
swn %lnk %sp+%z $0 $4
mxl %x $99
swn %x %sp+%z $0 $4
adr %lnk $uart_putc
jf %lnk %z $0
addi %sp %sp $4
lwp %lnk %sp+%z $1 $4
swn %lnk %sp+%z $0 $4
mxl %x $114
swn %x %sp+%z $0 $4
adr %lnk $uart_putc
jf %lnk %z $0
addi %sp %sp $4
lwp %lnk %sp+%z $1 $4
swn %lnk %sp+%z $0 $4
mxl %x $97
swn %x %sp+%z $0 $4
adr %lnk $uart_putc
jf %lnk %z $0
addi %sp %sp $4
lwp %lnk %sp+%z $1 $4
swn %lnk %sp+%z $0 $4
mxl %x $116
swn %x %sp+%z $0 $4
adr %lnk $uart_putc
jf %lnk %z $0
addi %sp %sp $4
lwp %lnk %sp+%z $1 $4
swn %lnk %sp+%z $0 $4
mxl %x $99
swn %x %sp+%z $0 $4
adr %lnk $uart_putc
jf %lnk %z $0
addi %sp %sp $4
lwp %lnk %sp+%z $1 $4
swn %lnk %sp+%z $0 $4
mxl %x $104
swn %x %sp+%z $0 $4
adr %lnk $uart_putc
jf %lnk %z $0
addi %sp %sp $4
lwp %lnk %sp+%z $1 $4
swn %lnk %sp+%z $0 $4
mxl %x $32
swn %x %sp+%z $0 $4
adr %lnk $uart_putc
jf %lnk %z $0
addi %sp %sp $4
lwp %lnk %sp+%z $1 $4
swn %lnk %sp+%z $0 $4
mxl %x $102
swn %x %sp+%z $0 $4
adr %lnk $uart_putc
jf %lnk %z $0
addi %sp %sp $4
lwp %lnk %sp+%z $1 $4
swn %lnk %sp+%z $0 $4
mxl %x $114
swn %x %sp+%z $0 $4
adr %lnk $uart_putc
jf %lnk %z $0
addi %sp %sp $4
lwp %lnk %sp+%z $1 $4
swn %lnk %sp+%z $0 $4
mxl %x $111
swn %x %sp+%z $0 $4
adr %lnk $uart_putc
jf %lnk %z $0
addi %sp %sp $4
lwp %lnk %sp+%z $1 $4
swn %lnk %sp+%z $0 $4
mxl %x $109
swn %x %sp+%z $0 $4
adr %lnk $uart_putc
jf %lnk %z $0
addi %sp %sp $4
lwp %lnk %sp+%z $1 $4
swn %lnk %sp+%z $0 $4
mxl %x $32
swn %x %sp+%z $0 $4
adr %lnk $uart_putc
jf %lnk %z $0
addi %sp %sp $4
lwp %lnk %sp+%z $1 $4
swn %lnk %sp+%z $0 $4
mxl %x $67
swn %x %sp+%z $0 $4
adr %lnk $uart_putc
jf %lnk %z $0
addi %sp %sp $4
lwp %lnk %sp+%z $1 $4
swn %lnk %sp+%z $0 $4
mxl %x $33
swn %x %sp+%z $0 $4
adr %lnk $uart_putc
jf %lnk %z $0
addi %sp %sp $4
lwp %lnk %sp+%z $1 $4
lwp %w %sp+%z $1 $4
lwp %y %sp+%z $1 $4
lwp %x %sp+%z $1 $4
lwp %lnk %sp+%z $1 $4
jf %lnk %z $0