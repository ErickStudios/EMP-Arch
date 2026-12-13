
_start:
    adr %sp $_stack
    adr %lnk $c_main
    jf %lnk %z $0

.hang:
    adr %lnk $.hang
    jf %lnk %z $0

mesg:
    byte 'Hi scratch from C!',0

    rsv (4*120)
_stack:
    rsv (4*32)