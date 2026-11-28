<?php
// UITSLUITEND voor tests: simuleert partnerantwoorden zonder netwerk. Geen echte partner, geen echt endpoint.
final class FakeTestPartner implements CalcuBatiPartnerAdapter
{
    public function __construct(private array $config) {}
    public function send(array $lead, int $timeoutSeconds): array
    {
        $behaviour = getenv('FAKE_PARTNER_BEHAVIOUR') ?: 'accepted';
        return ['status' => $behaviour];
    }
}
