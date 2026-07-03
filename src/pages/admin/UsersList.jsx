import { useEffect, useState } from 'react';
import { Box, Flex, Heading, Text, Stack, HStack, Spinner, Input, NativeSelect, Badge, Table, Circle, Pagination, ButtonGroup, IconButton } from '@chakra-ui/react';
import { FiX, FiUsers, FiChevronLeft, FiChevronRight } from 'react-icons/fi';
import { supabase } from '../../lib/supabase';
import { formatPrice, formatDate } from '../../utils/format';
import OrderDetailDrawer from '../../components/admin/OrderDetailDrawer';

const CLIENTES_POR_PAGINA = 15;

const ROL_CONFIG = {
    customer: {label: 'Cliente', palette: 'gray'},
    manager: {label: 'Gerente', palette: 'teal'},
    admin: {label: 'Administrador', palette: 'purple'}
};

const ESTADO_CONFIG = {
    pendiente_pago: {label: 'Pendiente de pago', palette: 'yellow'},
    pago_fallido: {label: 'Pago fallido', palette: 'red'},
    pagado: {label: 'Pagado', palette: 'teal'},
    enviado: {label: 'Enviado', palette: 'purple'},
    entregado: {label: 'Entregado', palette: 'green'},
    cancelado: {label: 'Cancelado', palette: 'red'}
};

function EstadoBadge({status}){
    const cfg = ESTADO_CONFIG[status] || {label: status, palette: 'gray'};
    return (
        <Badge colorPalette={cfg.palette} variant="subtle" borderRadius="md" px={2} py={0.5} fontSize="11px">
            {cfg.label}
        </Badge>
    );
}

function TipoBadge({esRegistrado, role}){
    if(!esRegistrado){
        return (
            <Badge colorPalette="orange" variant="subtle" borderRadius="md" px={2.5} py={1}>
                Invitado
            </Badge>
        );
    }
    const cfg = ROL_CONFIG[role] || {label: role || 'Cliente', palette: 'gray'};
    return(
        <Badge colorPalette={cfg.palette} variant="subtle" borderRadius="md" px={2.5} py={1}>
            {cfg.label}
        </Badge>
    );
}

function ClienteCard({ cliente, onClick}){
    return (
        <Box
            bg="white"
            border="1px solid"
            borderColor="gray.200"
            borderRadius="16px"
            p={4}
            cursor="pointer"
            _active={{bg: 'brand.cream'}}
            onClick={onClick}
        >
            <Flex justify="space-between" align="flex-start" gap={2} mb={2}>
                <Stack gap={0} minW={0}>
                    <Text fontWeight="600" fontSize="sm" color="brand.purple" truncate>
                        {cliente.nombre || 'Invitado'}
                    </Text>
                    <Text fontSize="xs" color="gray.500" truncate>
                        {cliente.email}
                    </Text>
                </Stack>
                <TipoBadge esRegistrado={cliente.es_registrado} role={cliente.role}/>
            </Flex>

            <Flex justify="space-between" align="center">
                <Text fontSize="xs" color="gray.600">
                    {cliente.total_pedidos} pedido{cliente.total_pedidos === 1 ? '' : 's'}
                    {cliente.ultimo_pedido ? ` · ${formatDate(cliente.ultimo_pedido)}` : ''}
                </Text>
                <Text fontSize="sm" fontWeight="700" color="brand.purple">
                    {formatPrice(cliente.gastado_confirmado_cents)}
                </Text>
            </Flex>
        </Box>
    );
}

function ClienteDetailDrawer({cliente, onClose, onVerPedido}){
    const [pedidos, setPedidos] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        let mounted = true;
        async function cargarPedidos(){
            setLoading(true);
            setError(null);

            const {data, error} = await supabase.from('orders')
                .select('id, status, payment_method, total_cents, created_at, tracking_number')
                .ilike('email', cliente.email).order('created_at', {ascending: false});

            if(!mounted) return;

            if(error){
                setError(error.message);
                setPedidos([]);
            }else{
                setPedidos(data || []);
            }
            setLoading(false);
        }

        cargarPedidos();
        return () => {mounted = false};
    }, [cliente.email]);

    return(
        <>
            <Box
                position="fixed"
                inset="0"
                bg="blackAlpha.500"
                zIndex={1000}
                onClick={onClose}
            />
            <Flex
                direction="column"
                position="fixed"
                top="0"
                right="0"
                h="100vh"
                w={{base:'100%', sm:'440px'}}
                bg="white"
                zIndex={1001}
                boxShadow="-4px 0 24px rgba(0, 0, 0, 0.12)"
            >
                <Flex
                    align="center"
                    justify="space-between"
                    px={5}
                    py={4}
                    borderBottom="1px solid"
                    borderColor="brand.purpleLight"
                    flexShrink={0}
                >
                    <Stack gap={0} minW={0}>
                        <Heading fontFamily="heading" fontSize="lg" fontWeight="600" color="brand.purple">
                            {cliente.nombre || 'Cliente'}
                        </Heading>
                        <Text fontSize="xs" color="gray.500">
                            {cliente.email}
                        </Text>
                    </Stack>
                    <Circle
                        size="32px"
                        bg="brand.purpleLight"
                        color="brand.purple"
                        cursor="pointer"
                        flexShrink={0}
                        _hover={{bg:'brand.pinkLight', color: 'brand.pinkDark'}}
                        onClick={onClose}
                    >
                        <Box as={FiX} boxSize="18px"/>
                    </Circle>
                </Flex>

                <Box flex="1" overflow="auto" px={5} py={5}>
                    <Stack gap={6}>
                        <HStack justify="space-between" align="flex-start">
                            <TipoBadge esRegistrado={cliente.es_registrado} role={cliente.role}/>
                            {cliente.es_registrado && cliente.registrado_desde && (
                                <Text fontSize="xs" color="gray.500">
                                     Cliente desde {formatDate(cliente.registrado_desde)}
                                </Text>
                            )}
                        </HStack>

                        <Flex gap={3} flexWrap="wrap">
                            <Stack
                                gap={0}
                                bg="brand.cream"
                                borderRadius="12px"
                                px={4}
                                py={3}
                                flex="1"
                                minW="120px"
                            >
                                <Text fontSize="11px" fontWeight="700" color="brand.purpleSoft" textTransform="uppercase" letterSpacing="0.5px">
                                    Gastado confirmado
                                </Text>
                                <Text fontSize="lg" fontWeight="700" color="brand.purple">
                                    {formatPrice(cliente.gastado_confirmado_cents)}
                                </Text>
                            </Stack>
                            <Stack
                                gap={0}
                                bg="brand.cream"
                                borderRadius="12px"
                                px={4}
                                py={3}
                                flex="1"
                                minW="120px"
                            >
                                <Text fontSize="11px" fontWeight="700" color="brand.purpleSoft" textTransform="uppercase" letterSpacing="0.5px">
                                    Total bruto
                                </Text>
                                <Text fontSize="lg" fontWeight="700" color="gray.600">
                                    {formatPrice(cliente.gastado_bruto_cents)}
                                </Text>
                            </Stack>
                        </Flex>

                        <Stack gap={3}>
                            <Text fontSize="11px" fontWeight="700" color="brand.purpleSoft" textTransform="uppercase" letterSpacing="0.5px">
                                Historial de pedidos ({cliente.total_pedidos})
                            </Text>

                            {loading ? (
                                <Flex justify="center" py={8}>
                                    <Spinner color="brand.purple" size="sm"/>
                                </Flex>
                            ) : error ? (
                                <Box bg="red.50" color="red.700" p={3} borderRadius="md" fontSize="sm">
                                    {error}
                                </Box>
                            ) : pedidos.length === 0 ? (
                                <Text fontSize="sm" color="gray.500">
                                    Sin pedidos registrados.
                                </Text>
                            ) : (
                                <Stack gap={2}>
                                    {pedidos.map((p) => (
                                        <Box
                                            key={p.id}
                                            border="1px solid"
                                            borderColor="gray.200"
                                            borderRadius="12px"
                                            p={3}
                                            cursor="pointer"
                                            _hover={{borderColor:'brand.purpleLight', bg:'brand.cream'}}
                                            onClick={() => onVerPedido(p.id)}
                                        >
                                            <Flex justify="space-between" align="center" mb={1}>
                                                <Text fontFamily="mono" fontSize="11px" color="gray.500">
                                                    #{p.id.slice(0, 8)}
                                                </Text>
                                                <EstadoBadge status={p.status}/>
                                            </Flex>
                                            <Flex justify="space-between" align="center">
                                                <Text fontSize="xs" color="gray.600">
                                                    {formatDate(p.created_at)}
                                                </Text>
                                                <HStack gap={2}>
                                                    <Text fontSize="sm" fontWeight="700" color="brand.purple">
                                                        {formatPrice(p.total_cents)}
                                                    </Text>
                                                    <Box as={FiChevronRight} boxSize="14px" color="brand.purpleSoft"/>
                                                </HStack>
                                            </Flex>
                                        </Box>
                                    ))}
                                </Stack>
                            )}
                        </Stack>
                    </Stack>
                </Box>
            </Flex>
        </>
    );
}

function UsersList(){
    const [clientes, setClientes] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const [clienteSel, setClienteSel] = useState(null);
    const [pedidoSelId, setPedidoSelId] = useState(null);

    const [filtroTipo, setFiltroTipo] = useState('');
    const [filtroRol, setFiltroRol] = useState('');
    const [busqueda, setBusqueda] = useState('');

    const [busquedaDebounced, setBusquedaDebounced] = useState('');
    const [pagina, setPagina] = useState(1);
    const [totalClientes, setTotalClientes] = useState(0);

    useEffect(() => {
        const timer = setTimeout(() => {
            setBusquedaDebounced(busqueda.trim());
            setPagina(1);
        }, 350);
        return () => clearTimeout(timer);
    }, [busqueda]);

    useEffect(() => {
        let mounted = true;

        async function cargarClientes(){
            setLoading(true);
            setError(null);

            const offset = (pagina - 1) * CLIENTES_POR_PAGINA;

            const [resDatos, resConteo] = await Promise.all([
                supabase.rpc('admin_clientes', {
                    p_busqueda: busquedaDebounced,
                    p_tipo: filtroTipo,
                    p_rol: filtroRol,
                    p_limite: CLIENTES_POR_PAGINA,
                    p_offset: offset
                }),
                supabase.rpc('admin_clientes_count', {
                    p_busqueda: busquedaDebounced,
                    p_tipo: filtroTipo,
                    p_rol: filtroRol
                })
            ]);

            if(!mounted) return;

            if(resDatos.error){
                setError(resDatos.error.message);
                setClientes([]);
                setTotalClientes(0);
            }else{
                setClientes(resDatos.data || []);
                setTotalClientes(resConteo.error ? 0 : (resConteo.data ?? 0));
            }
            setLoading(false);
        }

        cargarClientes();
        return () => {mounted = false;};
    }, [pagina, filtroTipo, filtroRol, busquedaDebounced]);

    function cerrarTodo(){
        setPedidoSelId(null);
        setClienteSel(null);
    }

    return(
        <Box p={{base: 4, md: 8}}>
            <Stack gap={1} mb={6}>
                <Heading fontFamily="heading" color="brand.purple">
                    Usuarios
                </Heading>
                <Text color="gray.600" fontSize="sm">
                    {loading ? 'Cargando...' : `${totalClientes} cliente${totalClientes === 1 ? '' : 's'}`}
                </Text>
            </Stack>

            <HStack gap={3} mb={5} flexWrap="wrap" align="flex-end">
                <NativeSelect.Root size="sm" w={{base: 'full', md:'200px'}}>
                    <NativeSelect.Field
                        value={filtroTipo}
                        onChange={(e) => {
                            setFiltroTipo(e.target.value);
                            if(e.target.value === 'invitado') setFiltroRol('');
                            setPagina(1);
                        }}
                    >
                        <option value="">Todos los tipos</option>
                        <option value="registrado">Registrados</option>
                        <option value="invitado">Invitados</option>
                    </NativeSelect.Field>
                    <NativeSelect.Indicator/>
                </NativeSelect.Root>

                <NativeSelect.Root size="sm" w={{base: 'full', md:'200px'}}>
                    <NativeSelect.Field
                        value={filtroRol}
                        disable={filtroTipo === 'invitado'}
                        onChange={(e) => {
                            setFiltroRol(e.target.value);
                            setPagina(1);
                        }}
                    >
                        <option value="">Todos los roles</option>
                        <option value="customer">Cliente</option>
                        <option value="manager">Gerente</option>
                        <option value="admin">Administrador</option>
                    </NativeSelect.Field>
                    <NativeSelect.Indicator/>
                </NativeSelect.Root>

                <Input
                    size="sm"
                    w={{base:'full', md:'260px'}}
                    placeholder="Buscar nombre o email"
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
                    Error al cargar clientes: {error}
                </Box>
            ) : clientes.length === 0 ? (
                <Stack align="center" py={16} gap={2}>
                    <Box as={FiUsers} boxSize="40px" color="brand.purpleLight"/>
                    <Text fontSize="sm" color="brand.purpleSoft">
                        Ningún cliente coincide con los filtros.
                    </Text>
                </Stack>
            ) : (
                <>
                    <Stack gap={3} display={{base: 'flex', md: 'none'}}>
                        {clientes.map((c) => (
                            <ClienteCard
                                key={c.email}
                                cliente={c}
                                onClick={() => setClienteSel(c)}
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
                                    <Table.ColumnHeader>Cliente</Table.ColumnHeader>
                                    <Table.ColumnHeader>Tipo</Table.ColumnHeader>
                                    <Table.ColumnHeader textAlign="center">Pedidos</Table.ColumnHeader>
                                    <Table.ColumnHeader textAlign="end">Gastado</Table.ColumnHeader>
                                    <Table.ColumnHeader textAlign="center">Último pedido</Table.ColumnHeader>
                                </Table.Row>
                            </Table.Header>
                            <Table.Body>
                                {clientes.map((c) => (
                                    <Table.Row
                                        key={c.email}
                                        cursor="pointer"
                                        _hover={{bg: 'brand.cream'}}
                                        onClick={() => setClienteSel(c)}
                                    >
                                        <Table.Cell>
                                            <Stack gap={0}>
                                                <Text fontWeight="600" fontSize="sm">
                                                    {c.nombre || '—'}
                                                </Text>
                                                <Text fontSize="xs" color="gray.500">
                                                    {c.email}
                                                </Text>
                                            </Stack>
                                        </Table.Cell>
                                        <Table.Cell>
                                            <TipoBadge esRegistrado={c.es_registrado} role={c.role}/>
                                        </Table.Cell>
                                        <Table.Cell textAlign="center" fontSize="sm">
                                            {c.total_pedidos}
                                        </Table.Cell>
                                        <Table.Cell textAlign="end" fontWeight="600">
                                            {formatPrice(c.gastado_confirmado_cents)}
                                        </Table.Cell>
                                        <Table.Cell textAlign="center" fontSize="xs" color="gray.600">
                                            {c.ultimo_pedido ? formatDate(c.ultimo_pedido) : '—'}
                                        </Table.Cell>
                                    </Table.Row>
                                ))}
                            </Table.Body>
                        </Table.Root>
                    </Box>
                </>
            )}

            {!loading && !error && totalClientes > CLIENTES_POR_PAGINA && (
                <Flex
                    justify={{base:'center', md:'space-between'}}
                    align="center"
                    mt={4}
                    flexWrap="wrap"
                    gap={3}
                >
                    <Text fontSize="xs" color="gray.500">
                        Mostrando {(pagina - 1) * CLIENTES_POR_PAGINA + 1}
                        –{Math.min(pagina * CLIENTES_POR_PAGINA, totalClientes)} de {totalClientes}
                    </Text>
                    <Pagination.Root
                        count={totalClientes}
                        pageSize={CLIENTES_POR_PAGINA}
                        page={pagina}
                        onPageChange={(e) => setPagina(e.page)}
                    >
                        <ButtonGroup variant="ghost" size="sm">
                            <Pagination.PrevTrigger asChild>
                                <IconButton aria-label='Página anterior' color="brand.purple">
                                    <FiChevronLeft/>
                                </IconButton>               
                            </Pagination.PrevTrigger>

                            <Pagination.Items
                                render={(page) => (
                                    <IconButton
                                        aria-label={`Página ${page.value}`}
                                        color="brand.purple"
                                        _selected={{bg:'brand.purple', color:'white'}}
                                    >
                                        {page.value}
                                    </IconButton>
                                )}
                            />
                            <Pagination.NextTrigger asChild>
                                <IconButton aria-label='Página siguiente' color="brand.purple">
                                    <FiChevronRight/>
                                </IconButton>
                            </Pagination.NextTrigger>
                        </ButtonGroup>
                    </Pagination.Root>
                </Flex>
            )}

            {pedidoSelId ? (
                <OrderDetailDrawer
                    orderId={pedidoSelId}
                    soloLectura
                    onBack={() => setPedidoSelId(null)}
                    onClose={cerrarTodo}
                />
            ) : clienteSel ? (
                <ClienteDetailDrawer
                    cliente={clienteSel}
                    onClose={() => setClienteSel(null)}
                    onVerPedido={(id) => setPedidoSelId(id)}
                />
            ) : null}
        </Box>
    );
}

export default UsersList;