<?php    
    header("Access-Control-Allow-Origin: *");    
    header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
    header('Access-Control-Allow-Headers: Content-Type, X-Requested-With');
  	header('Content-Type: application/json; charset=utf-8');
    $mysqli = new mysqli("localhost", "map_stat", "", "map_stat");
    $mysqli->set_charset("utf8mb4");

    class DBModel {
        public $mysqli;
        public $mode;
        public $table;
        public $action;
        public $data;
        public $result = [];
        public $error = null;
        public function __construct($preset) {
            if(!!$preset['mode']){
                $this->mode = $preset['mode'];
            }
            if(!!$preset['action']){
                $this->action = $preset['action'];
            }
            if(!!$preset['data']){
                $this->data = $preset['data'];
            }
        }

        public function getSQL() {
            $str  = "";
            if(!!$this->table){
                $str = "SELECT * FROM `{$this->table}`;";
            }
            return $str;
        }

        public function setSQL() {
            $str  = "";
            $setArray = [];
            if(!!$this->data && count($this->data)){
                foreach($this->data as $key => $val){
                    //echo "`{$key}` = '{$val[$key]}'";
                    if($key != 'id')
                        $setArray[] = "`{$key}` = '{$val}'";
                }

                if(!!$this->table){
                    $set = implode(', ', $setArray);
                    if(isset($this->data['id'])){
                        $str = "UPDATE `{$this->table}` SET {$set} WHERE `id` = {$this->data['id']};";
                    }
                    else{
                        $str = "INSERT INTO `{$this->table}` SET {$set};";
                    }
                }
            }
            return $str;
        }

        public function sendQuery(){
            if($this->mode === 'get')
                $res = $this->mysqli->query($this->getSQL());
            elseif($this->mode === 'set'){
                $res = $this->mysqli->query($this->setSQL());
            }
            if($res){
                foreach($res as $row){
                    //echo "row: ".$row;
                    $this->result[] = $row;
                }
                return count($this->result) ? $this->result : true;
            }
            else {
                $this->error = $this->error;
                return false;
            }
        }
    }

    class PoligonMeta extends DBModel {
        public function __construct($preset = null){
            parent::__construct($preset);
            $this->table = 'plgn_meta';
        }

    }

    class PoligonCoordinates extends DBModel {
        public function __construct($preset = null){
            parent::__construct($preset);
            $this->table = 'plgn_coordinates';
        }

    }
    
    $ret_array = array();

    //$actions = '[{"mode":"get","action":"plgn_meta"},{"mode":"get","action":"plgn_coordinates"}]';		
    $inputJSON = file_get_contents('php://input');
    $input = json_decode( $inputJSON, TRUE );
    //$input = json_decode( $actions, TRUE );

    ob_start();
    //print_r(json_encode($input));
    
    foreach($input as $row){
        echo "\n---------------------------";
        //print_r($row);
        if($row['mode'] == 'set'){
            if($row['action'] == 'poligon'){
                $errors = [];
                $data   = [];
                if(isset($row['data']['name'])) $data['name']               = $row['data']['name'];
                if(isset($row['data']['type'])) $data['type']               = $row['data']['type'];
                if(isset($row['data']['center'])) $data['center']           = json_encode($row['data']['center']);
                if(isset($row['data']['size'])) $data['size']               = $row['data']['size'];
                if(isset($row['data']['parentId'])) $data['parentId']       = $row['data']['parentId'];
                if(isset($row['data']['parentType'])) $data['parentType']   = $row['data']['parentType'];
                if(isset($row['data']['reg_exp'])) $data['reg_exp']         = json_encode($row['data']['reg_exp']);   
                if(isset($row['data']['id'])) $data['id']                   = $row['data']['id'];             
                $action         = new PoligonMeta();
                $action->data   = $data;
                $action->mode   = $row['mode'];
                $action->mysqli = $mysqli;
                echo $action->setSQL();
                if(!$action->sendQuery()) $errors[] = $action->error;

                $data           = [];
                if(isset($row['data']['coordinates'])) $data['coordinates'] = json_encode($row['data']['coordinates']);
                if(isset($row['data']['parentId'])) $data['parentId']       = $row['data']['parentId'];  
                if(isset($row['data']['id'])) $data['id']                   = $row['data']['id'];             
                $action         = new PoligonCoordinates();
                $action->data   = $data;
                $action->mode   = $row['mode'];
                $action->mysqli = $mysqli;  
                echo $action->setSQL(); 
                $res = $action->sendQuery();
                if(!$res) $errors[] = $action->error;
                if(count($errors) > 0){
                    $ret_array[$row['action']] = ["result" => "error", "errors" => $errors];
                }
                else{
                    $ret_array[$row['action']] = ["result" => "success"];
                    if(isset($data['id'])){
                        $ret_array[$row['action']]["id"] = $data["id"];
                    }
                }
            }
        }
        else{
            if($row['action'] == 'plgn_meta'){                   
                $action = new PoligonMeta();  
                $action->mysqli = $mysqli;
                $action->mode = $row['mode'];
                $action->sendQuery();
                $ret_array[$row['action']] = $action->result;
            }
            else{
                $action = new PoligonCoordinates();
                $action->mysqli = $mysqli;
                $action->mode = $row['mode'];
                $action->sendQuery();
                $ret_array[$row['action']] = $action->result;                
            }
        }    
    }

    file_put_contents("input-output.log", ob_get_clean());
    echo json_encode($ret_array, JSON_NUMERIC_CHECK|JSON_UNESCAPED_UNICODE);
