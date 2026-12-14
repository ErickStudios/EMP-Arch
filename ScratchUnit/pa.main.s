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
uart_print:
   swn %lnk %sp+%z $0 $4
   swn %x %sp+%z $0 $4
   swn %y %sp+%z $0 $4
   swn %w %sp+%z $0 $4
   subi %sp %sp $4
   mxl %n $24
   lw %x %sp+%n
   mxl %n $0
   sw %x %sp+%n
__while_0:
   mxl %n $0
   add %x %sp %n
   lw %x %x+%z
   lb %x %x+%z
   adr %w $__endwhile_1
   jf %w %x $1
   subi %sp %sp $4
   swn %lnk %sp+%z $0 $4
   mxl %n $8
   add %x %sp %n
   lw %x %x+%z
   lb %x %x+%z
   swn %x %sp+%z $0 $4
   adr %lnk $uart_putc
   jf %lnk %z $0
   addi %sp %sp $4
   lwp %lnk %sp+%z $1 $4
   addi %sp %sp $4
   mxl %n $0
   lw %x %sp+%n
   addi %x %x $1
   mxl %n $0
   sw %x %sp+%n
   adr %w $__while_0
   jf %w %x $0
__endwhile_1:
   addi %sp %sp $4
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
   subi %sp %sp $4
   swn %lnk %sp+%z $0 $4
   adr %x $mesg
   swn %x %sp+%z $0 $4
   adr %lnk $uart_print
   jf %lnk %z $0
   addi %sp %sp $4
   lwp %lnk %sp+%z $1 $4
   addi %sp %sp $4
   lwp %w %sp+%z $1 $4
   lwp %y %sp+%z $1 $4
   lwp %x %sp+%z $1 $4
   lwp %lnk %sp+%z $1 $4
   jf %lnk %z $0