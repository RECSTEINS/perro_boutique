import { useEffect, useState } from 'react';
import { Box, Flex, Heading, Text, Stack, HStack, Spinner, Input, NativeSelect, Badge, Table, Image, Circle, Button, Pagination, ButtonGroup, IconButton } from "@chakra-ui/react";
import { FiX, FiCheck, FiTruck, FiDollarSign, FiRefreshCw, FiChevronLeft, FiChevronRight } from 'react-icons/fi';
import toast from 'react-hot-toast';
import { supabase } from '../../lib/supabase';
import { formatPrice, formatDate } from '../../utils/format';
import OrderDetailDrawer from '../../components/admin/OrderDetailDrawer';

function parseAddress(raw){
    if(!raw) return null;
    if(typeof raw === 'object') return raw;
    try{
        return JSON.parse(raw);
    } catch{
        return null;
    }
}

const METODO_LABEL = {
    oxxo: 'OXXO',
    transferencia: 'Transferencia',
    contra_entrega: 'Contra entrega'
};

function metodoLabel(pm){
    if(!pm) return 'Tarjeta';
    return METODO_LABEL[pm] || pm;
}

const PEDIDOS_POR_PAGINA = 15;
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function aplicarBusqueda(query, q){
    const limpio = q.replace(/[,()"]/g, '').trim();
    if(!limpio) return query;

    if(UUID_REGEX.test(limpio)){
        return query.eq('id', limpio);
    }

    return query.or(
        `email.ilike.%${limpio}%,shipping_address->>fullName.ilike.%${limpio}%,short_id.ilike.%${limpio.toLowerCase()}%`
    );
}

const ESTADO_CONFIG = {
    pendiente_pago: {label: 'Pendiente de pago', palette: 'yellow'},
    pagado: {label: 'Pagado', palette: 'teal'},
    enviado: {label: 'Enviado', palette: 'purple'},
    entregado: {label: 'Entregado', palette: 'green'},
    cancelado: {label: 'Cancelado', palette: 'red'}
}

function EstadoBadge({status}){
    const cfg = ESTADO_CONFIG[status] || {label: status, palette: 'gray'};
    return(
        <Badge colorPalette={cfg.palette} variant="subtle" borderRadius="md" px={2.5} py={1}>
            {cfg.label}
        </Badge>
    )
}

function OrderCard({order, onClick}){
    const addr = parseAddress(order.shipping_address);
    const nombre = addr?.fullName || '—';

    return(
        <Box
            bg="white"
            border="1px solid"
            borderColor="gray.200"
            borderRadius="16px"
            p={4}
            cursor="pointer"
            _active={{bg:'brand.cream'}}
            onClick={onClick}
        >
            <Flex justify="space-between" align="flex-start" gap={2} mb={2}>
                <Stack gap={0} minW={0}>
                    <Text fontWeight="600" fontSize="sm" color="brand.purple" truncate>
                        {nombre}
                    </Text>
                    <Text fontSize="xs" color="gray.500" truncate>
                        {order.email}
                    </Text>
                </Stack>
                <EstadoBadge status={order.status}/>
            </Flex>

            <Flex justify="space-between" align="center">
                <Text fontSize="xs" color="gray.600">
                    {metodoLabel(order.payment_method)} · {formatDate(order.created_at)}
                </Text>
                <Text fontSize="sm" fontWeight="700" color="brand.purple">
                    {formatPrice(order.total_cents)}
                </Text>
            </Flex>

            <Text fontFamily="mono" fontSize="10px" color="gray.400" mt={1}>
                #{order.id.slice(0,8)}
            </Text>
        </Box>
    );
}

function OrdersList(){
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const [pedidoSel, setPedidoSel] = useState(null);

    const [filtroEstado, setFiltroEstado] = useState('');
    const [filtroMetodo, setFiltroMetodo] = useState('');
    const [busqueda, setBusqueda] = useState('');

    const [busquedaDebounced, setBusquedaDebounced] = useState('');
    const [pagina, setPagina] = useState(1);
    const [totalPedidos, setTotalPedidos] = useState(0);

    const [saldo, setSaldo] = useState(null);
    const [cargandoSaldo, setCargandoSaldo] = useState(false);
    const [errorSaldo, setErrorSaldo] = useState(false);

    useEffect(() => {
        const timer = setTimeout(() => {
            setBusquedaDebounced(busqueda.trim());
            setPagina(1);
        }, 350);
        return () => clearTimeout(timer);
    },[busqueda]);

    useEffect(() => {
        let mounted = true;

        async function cargarPedidos(){
            setLoading(true);
            setError(null);
            
            const desde = (pagina - 1) * PEDIDOS_POR_PAGINA;
            const hasta = desde + PEDIDOS_POR_PAGINA - 1;

            let query = supabase.from('orders').select(
                'id, email, phone, status, payment_method, subtotal_cents, shipping_cents, total_cents, shipping_address, shipping_carrier, shipping_service, tracking_number, created_at',
                {count: 'exact'}
            );

            if(filtroEstado){
                query = query.eq('status', filtroEstado);
            }

            if(filtroMetodo){
                if(filtroMetodo === 'tarjeta'){
                    query = query.is('payment_method', null);
                } else{
                    query = query.eq('payment_method', filtroMetodo);
                }
            }

            query = aplicarBusqueda(query, busquedaDebounced);

            const {data, error, count} = await query.order('created_at', {ascending: false}).range(desde, hasta);

            if(!mounted) return;

            if(error){
                setError(error.message);
                setOrders([]);
                setTotalPedidos(0);
            } else{
                setOrders(data || []);
                setTotalPedidos(count ?? 0);
            }
            setLoading(false);
        }

        cargarPedidos();
        return() => {
            mounted = false;
        };
    }, [pagina, filtroEstado, filtroMetodo, busquedaDebounced]);

    function handleMarcadoPagado(orderId){
        setOrders((prev) =>
            prev.map((o) =>
                o.id === orderId ? {...o, status: 'pagado'} : o
            )
        );
        setPedidoSel((prev) =>
            prev && prev.id === orderId ? {...prev, status: 'pagado'} : prev
        );
    }

    function handleGuiaGenerada(orderId, trackingNumber){
        setOrders((prev) =>
            prev.map((o) =>
                o.id === orderId ? {...o, status: 'enviado', tracking_number: trackingNumber} : o
            )
        );
        setPedidoSel((prev) =>
            prev && prev.id === orderId ? {...prev, status: 'enviado', tracking_number: trackingNumber} : prev
        );
    }

    async function consultarSaldo(){
        setCargandoSaldo(true);
        setErrorSaldo(false);

        const {data, error} = await supabase.functions.invoke('consultar-saldo');

        setCargandoSaldo(false);

        if(error || !data || typeof data.balance !== 'number'){
            setErrorSaldo(true);
            setSaldo(null);
            return;
        }
        setSaldo(data.balance);
    }
    
    useEffect(() => {
        consultarSaldo();
    }, []);

    return(
        <Box p={{base: 4, md: 8}}>
            <Flex justify="space-between" align="flex-start" mb={6} gap={4} flexWrap="wrap">
                <Stack gap={1}>
                <Heading fontFamily="heading" color="brand.purple">
                    Pedidos                    
                </Heading>
                <Text color="gray.600" fontSize="sm">
                    {loading
                        ? 'Cargando...'
                        : `${totalPedidos} pedido${totalPedidos === 1 ? '' : 's'}`
                    }
                </Text>
            </Stack>
            <Box
                bg={errorSaldo ? 'orange.50' : 'brand.cream'}
                border="1px solid"
                borderColor={errorSaldo ? 'orange.200' : 'brand.purpleLight'}
                borderRadius="16px"
                px={5}
                py={4}
                display="flex"
                alignItems="center"
                justifyContent="space-between"
            >
                <HStack gap={3}>
                    <Circle size="40px" bg="brand.purpleLight">
                        <Box as={FiDollarSign} boxSize="20px" color="brand.purple"/>
                    </Circle>
                    <Stack gap={0}>
                        <Text fontSize="11px" fontWeight="700" color="brand.purpleSoft" letterSpacing="0.5px" textTransform="uppercase">
                            Saldo Envíosperros
                        </Text>
                        {cargandoSaldo ? (
                            <Spinner size="sm" color="brand.purple"/>
                        ) : (
                            <Text fontSize="22px" fontWeight="600" color="brand.purple">
                                {formatPrice(Math.round((saldo || 0) * 100))}
                            </Text>
                        )}
                    </Stack>
                </HStack>
                <Button
                    size="sm"
                    variant="outline"
                    borderColor="brand.purpleLight"
                    color="brand.purple"
                    borderRadius="pill"
                    onClick={consultarSaldo}
                    loading={cargandoSaldo}
                >
                    <Box as={FiRefreshCw} boxSize="16px"/>
                </Button>
            </Box>
            </Flex>

            <HStack gap={3} mb={5} flexWrap="wrap" align={'flex-end'}>
                <NativeSelect.Root size="sm" maxW="200px">
                    <NativeSelect.Field 
                        value={filtroEstado} 
                        onChange={(e) => {
                            setFiltroEstado(e.target.value);
                            setPagina(1);
                        }}
                    >
                        <option value="">Todos los estados</option>
                        <option value="pendiente_pago">Pendiente de pago</option>
                        <option value="pagado">Pagado</option>
                        <option value="enviado">Enviado</option>
                        <option value="entregado">Entregado</option>
                        <option value="cancelado">Cancelado</option>
                    </NativeSelect.Field>
                    <NativeSelect.Indicator/>
                </NativeSelect.Root>

                <NativeSelect.Root size="sm" maxW="200px">
                    <NativeSelect.Field 
                        value={filtroMetodo} 
                        onChange={(e) => {
                            setFiltroMetodo(e.target.value);
                            setPagina(1);
                        }}
                    >
                        <option value="">Todos los métodos</option>
                        <option value="tarjeta">Tarjeta</option>
                        <option value="oxxo">OXXO</option>
                        <option value="transferencia">Transferencia</option>
                        <option value="contra_entrega">Contra entrega</option>
                    </NativeSelect.Field>
                    <NativeSelect.Indicator/>
                </NativeSelect.Root>

                <Input
                    size="sm"
                    maxW="260px"
                    placeholder='Buscar nombre, email o  # de pedido'
                    value={busqueda}
                    onChange={(e) => setBusqueda(e.target.value)}
                />
            </HStack>

            {loading ? (
                <Flex justify="center" py={16}>
                    <Spinner color="brand.purple"/>
                </Flex>
            ) : error ? (
                <Box bg="red.50" color="red.700" p={4} borderRadius="md" fontSize="sm">
                    Error al cargar pedidos: {error}
                </Box>
            ) : orders.length === 0 ? (
                <Box
                    bg="white"
                    border="1px solid"
                    borderColor="gray.200"
                    borderRadius="16px"
                    p={10}
                    textAlign="center"
                    color="gray.500"
                >
                    No hay pedidos que coincidan con los filtros.
                </Box>
            ) : (

                <>
                    <Stack gap={3} display={{base:'flex', md: 'none'}}>
                        {orders.map((o) => (
                            <OrderCard
                                key={o.id}
                                order={o}
                                onClick={() => setPedidoSel(o)}
                            />
                        ))}
                    </Stack>

                    <Box
                        display={{base:'none', md:'block'}}
                        bg="white"
                        border="1px solid"
                        borderColor="gray.200"
                        borderRadius="16px"
                        overflow="hidden"
                    >
                        <Table.Root size="sm" interactive>
                            <Table.Header bg="brand.cream">
                                <Table.Row>
                                    <Table.ColumnHeader>Pedido</Table.ColumnHeader>
                                    <Table.ColumnHeader>Cliente</Table.ColumnHeader>
                                    <Table.ColumnHeader>Método</Table.ColumnHeader>
                                    <Table.ColumnHeader>Estado</Table.ColumnHeader>
                                    <Table.ColumnHeader textAlign="end">Total</Table.ColumnHeader>
                                    <Table.ColumnHeader textAlign="center">Fecha</Table.ColumnHeader>
                                </Table.Row>
                            </Table.Header>
                            <Table.Body>
                                {orders.map((o) =>{
                                    const addr = parseAddress(o.shipping_address);
                                    const nombre = addr?.fullName || '—';
                                    return(
                                        <Table.Row
                                            key={o.id}
                                            cursor="pointer"
                                            _hover={{bg: 'brand.cream'}}
                                            onClick={() => setPedidoSel(o)}
                                        >
                                            <Table.Cell
                                                fontFamily="mono"
                                                fontSize="xs"
                                                color="gray.500"
                                            >
                                                #{o.id.slice(0.8)}
                                            </Table.Cell>
                                            <Table.Cell>
                                                <Stack gap={0}>
                                                    <Text fontWeight="600" fontSize="sm">
                                                        {nombre}
                                                    </Text>
                                                    <Text fontSize="xs" color="gray.500">
                                                        {o.email}
                                                    </Text>
                                                </Stack>
                                            </Table.Cell>
                                            <Table.Cell fontSize="sm">
                                                {metodoLabel(o.payment_method)}
                                            </Table.Cell>
                                            <Table.Cell>
                                                <EstadoBadge status={o.status} />
                                            </Table.Cell>
                                            <Table.Cell textAlign="end" fontWeight="600">
                                                {formatPrice(o.total_cents)}
                                            </Table.Cell>
                                            <Table.Cell textAlign="center" fontSize="xs" color="gray.600">
                                                {formatDate(o.created_at)}
                                            </Table.Cell>
                                        </Table.Row>
                                    );
                                })}
                            </Table.Body>
                        </Table.Root>
                    </Box>
                </>
            )}

            {!loading && !error && totalPedidos > PEDIDOS_POR_PAGINA && (
                <Flex 
                    justify={{base:'center', md:'space-between'}}
                    align="center" 
                    mt={4} 
                    flexWrap="wrap" 
                    gap={3}
                >
                    <Text fontSize="xs" color="gray.500">
                        Mostrando {(pagina - 1) * PEDIDOS_POR_PAGINA + 1}
                        –{Math.min(pagina * PEDIDOS_POR_PAGINA, totalPedidos)} de {totalPedidos}
                    </Text>
                    <Pagination.Root
                        count={totalPedidos}
                        pageSize={PEDIDOS_POR_PAGINA}
                        page={pagina}
                        onPageChange={(e) => setPagina(e.page)}
                    >
                        <ButtonGroup variant="ghost" size="sm">
                            <Pagination.PrevTrigger asChild>
                                <IconButton aria-label="Página anterior" color="brand.purple">
                                    <FiChevronLeft/>
                                </IconButton>
                            </Pagination.PrevTrigger>

                            <Pagination.Items
                                render={(page) => (
                                    <IconButton
                                        aria-label={`Página ${page.value}`}
                                        color="brand.purple"
                                        _selected={{bg: 'brand.purple', color: 'white'}}
                                    >
                                        {page.value}
                                    </IconButton>
                                )}
                            />
                            <Pagination.NextTrigger asChild>
                                <IconButton aria-label="Página siguiente" color="brand.purple">
                                    <FiChevronRight/>
                                </IconButton>
                            </Pagination.NextTrigger>
                        </ButtonGroup>
                    </Pagination.Root>
                </Flex>
            )}

            {pedidoSel && (
                <OrderDetailDrawer
                    orderId={pedidoSel.id}
                    onClose={() => setPedidoSel(null)}
                    onMarcadoPagado={handleMarcadoPagado}
                    onGuiaGenerada={handleGuiaGenerada}
                />
            )}
        </Box>
    );
}

export default OrdersList;